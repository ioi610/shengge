"""Apply verified, idempotent optimizations to the pinned private build source."""
import hashlib
import sys
from pathlib import Path

ORIGINAL_SHA256 = "891168a838301bd2baa5e8b87422a854dafeeb7da914d40a2e4c6bf33ff448ed"
INCLUDE = '#include "shengge-repeat-guard.hpp"\n'
ANCHOR = '                    // sometimes, the decoding can get stuck in a repetition loop'
GUARD = '''                    // A short recording cannot justify a stalled 64-token cycle.
                    // Fail this hypothesis, retaining the normal fallback and final pass.
                    if (n_samples <= 8*WHISPER_SAMPLE_RATE &&
                        it + 1 < (int)temperatures.size() &&
                        (result_len == 0 || seek_delta < 100*WHISPER_CHUNK_SIZE/2) &&
                        shengge_repeated_text(decoder.sequence.tokens, whisper_token_eot(ctx))) {
                        failed = true;
                        continue;
                    }
'''
ENCODER_PATCHES = [
    ('    // auto-detect language if not specified\n',
     '''    // The language probe encodes this very same first audio window.
    // Retain it only inside this call; another recording must encode afresh.
    bool shengge_language_encoded = false;
    const int shengge_language_audio_ctx = state->exp_n_audio_ctx;
    // auto-detect language if not specified
'''),
    ('        state->lang_id = lang_id;\n        params.language = whisper_lang_str(lang_id);',
     '''        shengge_language_encoded = true;
        state->lang_id = lang_id;
        params.language = whisper_lang_str(lang_id);'''),
    ('''        // encode audio features starting at offset seek
        if (!whisper_encode_internal(*ctx, *state, seek, params.n_threads, params.abort_callback, params.abort_callback_user_data)) {''',
     '''        // Language detection leaves encoder features and cross-attention
        // keys intact. Reuse exactly once, at offset zero with the same shape.
        // Preserve custom encoder callbacks and normal cancellation behavior.
        const bool shengge_reuse_encoder = shengge_language_encoded && seek == 0 &&
            state->exp_n_audio_ctx == shengge_language_audio_ctx && !params.encoder_begin_callback;
        shengge_language_encoded = false;
        if (shengge_reuse_encoder && params.abort_callback && params.abort_callback(params.abort_callback_user_data)) {
            return -6;
        }
        // encode audio features starting at offset seek
        if (!shengge_reuse_encoder && !whisper_encode_internal(*ctx, *state, seek, params.n_threads, params.abort_callback, params.abort_callback_user_data)) {'''),
]

def prepare(source: Path):
    target = source / 'src/whisper.cpp'
    current = target.read_text()
    # Recognize only our exact patch, then verify the original pinned input.
    original = current
    if 'shengge_language_encoded' in original:
        for before, after in ENCODER_PATCHES:
            if original.count(after) != 1:
                raise ValueError('Unrecognized existing encoder reuse patch')
            original = original.replace(after, before, 1)
    if original.startswith(INCLUDE):
        original = original[len(INCLUDE):]
        if original.count(GUARD) != 1:
            raise ValueError('Unrecognized existing decoder patch')
        original = original.replace(GUARD, '', 1)
    if hashlib.sha256(original.encode()).hexdigest() != ORIGINAL_SHA256:
        raise ValueError('Expected unmodified whisper.cpp d1be6fde or this exact guard patch')
    if original.count(ANCHOR) != 1:
        raise ValueError('Pinned decoder insertion point changed')
    patched = INCLUDE + original.replace(ANCHOR, GUARD + ANCHOR, 1)
    for before, after in ENCODER_PATCHES:
        if patched.count(before) != 1:
            raise ValueError('Pinned encoder insertion point changed')
        patched = patched.replace(before, after, 1)
    if patched != current:
        target.write_text(patched)
    header = Path(__file__).with_name('repetition-guard.hpp').read_bytes()
    destination = source / 'src/shengge-repeat-guard.hpp'
    if not destination.exists() or destination.read_bytes() != header:
        destination.write_bytes(header)
    print('Prepared pinned decoder with repetition guard and same-window encoder reuse')

if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('Usage: python3 prepare-source.py WHISPER_SOURCE')
    prepare(Path(sys.argv[1]))
