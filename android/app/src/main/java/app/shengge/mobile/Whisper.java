package app.shengge.mobile;
final class Whisper {
 static { System.loadLibrary("shengge-asr"); }
 static native long open(String path);
 static native String decode(long handle,float[] audio,String language);
 static native void close(long handle);
}
