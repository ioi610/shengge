package app.shengge.mobile;
import android.content.Context;
import android.webkit.WebView;
import androidx.test.core.app.ActivityScenario;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.json.JSONArray;
import java.io.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicReference;
import static org.junit.Assert.*;
@RunWith(AndroidJUnit4.class)
public class InstalledAppTest {
 private String js(ActivityScenario<MainActivity> scenario,String expression)throws Exception {
  CountDownLatch latch=new CountDownLatch(1);AtomicReference<String> result=new AtomicReference<>();
  scenario.onActivity(activity->{try{var field=MainActivity.class.getDeclaredField("ui");field.setAccessible(true);((WebView)field.get(activity)).evaluateJavascript(expression,value->{result.set(value);latch.countDown();});}catch(Exception e){throw new RuntimeException(e);}});
  assertTrue("UI bridge reply",latch.await(10,TimeUnit.SECONDS));return result.get();
 }
 private void waitFor(ActivityScenario<MainActivity> s,String expression)throws Exception {
  long until=System.currentTimeMillis()+20000;while(System.currentTimeMillis()<until){if("true".equals(js(s,expression)))return;Thread.sleep(100);}fail("Timed out: "+expression);
 }
 @Test public void collectionSurvivesRestart()throws Exception {
  String name="QA collection "+System.currentTimeMillis();
  try(var s=ActivityScenario.launch(MainActivity.class)){
   waitFor(s,"!!document.getElementById('create')?.onclick");
   js(s,"document.getElementById('create').click()");waitFor(s,"document.getElementById('editor').open");
   js(s,"document.getElementById('name').value='"+name+"';document.getElementById('save-editor').click()");
   waitFor(s,"document.getElementById('collections').textContent.includes('"+name+"')");
   androidx.test.uiautomator.UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).takeScreenshot(new File(InstrumentationRegistry.getInstrumentation().getTargetContext().getExternalFilesDir(null),"android-home.png"));
  }
  try(var s=ActivityScenario.launch(MainActivity.class)){waitFor(s,"document.getElementById('collections')?.textContent.includes('"+name+"')===true");}
 }
 @Test public void bundledRecognizerTranscribesJapaneseAudio()throws Exception {
  Context context=InstrumentationRegistry.getInstrumentation().getTargetContext();
  File model=new File(context.getFilesDir(),"test-model.bin");
  try(InputStream in=context.getAssets().open("ggml-small-q5_1.bin");OutputStream out=new FileOutputStream(model)){byte[] b=new byte[65536];int n;while((n=in.read(b))!=-1)out.write(b,0,n);}
  ByteArrayOutputStream bytes=new ByteArrayOutputStream();
  try(InputStream in=InstrumentationRegistry.getInstrumentation().getContext().getAssets().open("cafe.f32")){byte[] b=new byte[65536];int n;while((n=in.read(b))!=-1)bytes.write(b,0,n);}
  var buffer=java.nio.ByteBuffer.wrap(bytes.toByteArray()).order(java.nio.ByteOrder.LITTLE_ENDIAN).asFloatBuffer();float[] pcm=new float[buffer.remaining()];buffer.get(pcm);
  long handle=Whisper.open(model.getAbsolutePath());assertNotEquals("Model loads on device",0,handle);
  try{long started=System.currentTimeMillis();String result=Whisper.decode(handle,pcm,"ja");System.out.println("Whisper Japanese transcription ms="+(System.currentTimeMillis()-started));assertNotNull(result);JSONArray lines=new JSONArray(result);assertTrue("Japanese speech produced captions: "+result,lines.length()>0);assertTrue("Speech content, not canned captions: "+result,result.contains("コーヒー"));for(int i=0;i<lines.length();i++){var l=lines.getJSONObject(i);assertTrue(l.getDouble("endMs")>l.getDouble("startMs"));}}finally{Whisper.close(handle);model.delete();}
 }
}
