"""Fetch the pinned, hash-verified desktop dependencies, without the legacy launcher."""
import importlib.util, pathlib, shutil, sys, zipfile
spec=importlib.util.spec_from_file_location('portable',pathlib.Path(__file__).parents[1]/'portable/package.py')
p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p)
target=sys.argv[1];out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
cache=pathlib.Path.home()/'.cache/shengge'/p.version;cache.mkdir(parents=True,exist_ok=True)
model=p.obtain(cache,'ggml-small-q5_1.bin','https://huggingface.co/ggerganov/whisper.cpp/resolve/5359861c739e955e79d9a303bcbc70fb988958b1/ggml-small-q5_1.bin',p.model_hash)
shutil.copy2(model,out/'ggml-small-q5_1.bin')
archive=p.obtain(cache,target+'.zip',f'https://storage.googleapis.com/chrome-for-testing-public/{p.version}/{target}/chrome-{target}.zip',p.digests[target])
with zipfile.ZipFile(archive) as z:
 for info in z.infolist():
  rel=pathlib.PurePosixPath(info.filename)
  if rel.parts[0]!='chrome-'+target or '..' in rel.parts:raise ValueError('Invalid runtime path')
  dest=out/'runtime'/pathlib.Path(*rel.parts[1:])
  if info.is_dir():dest.mkdir(parents=True,exist_ok=True);continue
  dest.parent.mkdir(parents=True,exist_ok=True)
  with z.open(info) as src,dest.open('wb') as f:shutil.copyfileobj(src,f)
  if info.external_attr>>16:dest.chmod((info.external_attr>>16)&0o777)
