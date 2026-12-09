package app.shengge.mobile;
import android.Manifest;
import android.webkit.*;
import android.graphics.Color;
import androidx.test.core.app.ActivityScenario;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.uiautomator.*;
import org.junit.Test;import org.junit.runner.RunWith;
import org.json.*;import java.io.*;import java.nio.charset.StandardCharsets;import java.util.concurrent.*;import java.util.concurrent.atomic.AtomicReference;
import static org.junit.Assert.*;
/** Real Activity, WebViews, video, native bridges and MediaProjection/Whisper.
 * Only the remote site's HTTP bytes are replaced by a reproducible test fixture. */
@RunWith(AndroidJUnit4.class)
public class PlaybackFlowTest {
 private final String url="https://www.youtube.com/watch?v=SGnative001";
 private WebView web(MainActivity a,String name){try{var f=MainActivity.class.getDeclaredField(name);f.setAccessible(true);return (WebView)f.get(a);}catch(Exception e){throw new RuntimeException(e);}}
 private String js(ActivityScenario<MainActivity> s,String name,String expression)throws Exception{var done=new CountDownLatch(1);var out=new AtomicReference<String>();s.onActivity(a->web(a,name).evaluateJavascript(expression,v->{out.set(v);done.countDown();}));assertTrue(done.await(10,TimeUnit.SECONDS));return out.get();}
 private void waitFor(ActivityScenario<MainActivity>s,String web,String expression,long timeout)throws Exception{long end=System.currentTimeMillis()+timeout;while(System.currentTimeMillis()<end){if("true".equals(js(s,web,expression)))return;Thread.sleep(100);}System.out.println("VIDEO_DIAGNOSTICS "+js(s,"video","JSON.stringify({url:location.href,secure:isSecureContext,uuid:typeof crypto.randomUUID,tracks:[...document.querySelector('video').textTracks].map(t=>({mode:t.mode,cues:t.cues?.length})),time:document.querySelector('video').currentTime,duration:document.querySelector('video').duration,error:window.qaError})"));fail(web+" timed out: "+expression+" UI="+js(s,"ui","document.body.innerText"));}
 private void click(ActivityScenario<MainActivity>s,String id)throws Exception{js(s,"ui","document.getElementById('"+id+"').click()");}
 private WebResourceResponse videoResponse(WebResourceRequest request,byte[] movie){
  String range=request.getRequestHeaders().entrySet().stream().filter(e->e.getKey().equalsIgnoreCase("Range")).map(e->e.getValue()).findFirst().orElse("");
  var match=java.util.regex.Pattern.compile("bytes=(\\d+)-(\\d*)").matcher(range);
  if(match.matches()){int start=Integer.parseInt(match.group(1)),end=match.group(2).isEmpty()?movie.length-1:Math.min(Integer.parseInt(match.group(2)),movie.length-1);if(start>=movie.length||end<start)return new WebResourceResponse("video/mp4",null,416,"Range Not Satisfiable",java.util.Map.of("Content-Range","bytes */"+movie.length),new ByteArrayInputStream(new byte[0]));return new WebResourceResponse("video/mp4",null,206,"Partial Content",java.util.Map.of("Accept-Ranges","bytes","Content-Range","bytes "+start+"-"+end+"/"+movie.length,"Content-Length",String.valueOf(end-start+1)),new ByteArrayInputStream(movie,start,end-start+1));}
  return new WebResourceResponse("video/mp4",null,200,"OK",java.util.Map.of("Accept-Ranges","bytes","Content-Length",String.valueOf(movie.length)),new ByteArrayInputStream(movie));
 }
 private void prepare(ActivityScenario<MainActivity>s,boolean captions)throws Exception{
  byte[] movie;try(var in=InstrumentationRegistry.getInstrumentation().getContext().getAssets().open("cafe.mp4")){movie=in.readAllBytes();}
  String html="<!doctype html><meta charset=utf-8><meta name=viewport content=width=device-width><title>Japanese playback QA</title><video playsinline controls preload=auto src='https://www.youtube.com/qa.mp4' style='width:100%'></video><script>window.onerror=(m)=>window.qaError=String(m);const v=document.querySelector('video');"+(captions?"const t=v.addTextTrack('subtitles','日本語','ja');t.mode='hidden';for(const [a,b,s] of [[2,6.5,'今日は、何にしますか。'],[8.5,13,'温かいコーヒーをください。'],[15,19.5,'砂糖とミルクは、いりますか。']])t.addCue(new VTTCue(a,b,s));":"")+"</script>";
  s.onActivity(a->{a.getPreferences(0).edit().clear().commit();WebView v=web(a,"video");v.setWebViewClient(new WebViewClient(){public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest r){String u=r.getUrl().getPath();if(u.equals("/qa.mp4"))return videoResponse(r,movie);if(u.equals("/watch"))return new WebResourceResponse("text/html","UTF-8",new ByteArrayInputStream(html.getBytes(StandardCharsets.UTF_8)));return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));}public void onPageFinished(WebView view,String u){try{var f=MainActivity.class.getDeclaredField("mediaScript");f.setAccessible(true);view.evaluateJavascript((String)f.get(a),null);}catch(Exception e){throw new RuntimeException(e);}}});});
  waitFor(s,"ui","!!document.getElementById('open')?.onsubmit",20000);
  js(s,"ui","document.getElementById('link').value='"+(captions?url:"https://www.youtube.com/watch?v=SGspeech001")+"';document.getElementById('open').requestSubmit()");
  waitFor(s,"video","document.querySelector('video')?.readyState>=2",20000);
  waitFor(s,"ui","!document.getElementById('practice').hidden&&!document.getElementById('shadow').disabled",20000);
 }
 private void practice(ActivityScenario<MainActivity>s)throws Exception{
  js(s,"ui","document.getElementById('target').value='1';document.getElementById('target').dispatchEvent(new Event('change'))");Thread.sleep(300);
  click(s,"shadow");waitFor(s,"video","!document.querySelector('video').paused&&document.querySelector('video').currentTime>=2",15000);
  waitFor(s,"ui","document.getElementById('status').textContent==='轮到你跟读'",20000);
  assertEquals("true",js(s,"video","document.querySelector('video').paused"));
  waitFor(s,"video","!document.querySelector('video').paused&&document.querySelector('video').currentTime>=8.4",20000);
  click(s,"cue");waitFor(s,"ui","document.getElementById('status').textContent==='接下一句'",20000);
  assertEquals("true",js(s,"video","document.querySelector('video').paused&&document.querySelector('video').currentTime<8.25"));
  assertEquals("true",js(s,"ui","!document.getElementById('lines').textContent.includes('コーヒー')"));
  click(s,"play");waitFor(s,"ui","!document.getElementById('rating').hidden",20000);
  AtomicReference<String> text=new AtomicReference<>();s.onActivity(a->{try{var f=MainActivity.class.getDeclaredField("caption");f.setAccessible(true);var c=(android.widget.TextView)f.get(a);text.set(c.getText().toString());assertNull("Caption has no opaque background",c.getBackground());}catch(Exception e){throw new RuntimeException(e);}});
  assertTrue("Native caption reveals answer: "+text.get(),text.get().contains("コーヒー"));
  js(s,"ui","document.querySelector('[data-rating=stuck]').click()");Thread.sleep(300);click(s,"review");waitFor(s,"ui","document.getElementById('status').textContent==='接下一句'",20000);
  assertEquals("true",js(s,"ui","document.getElementById('lines').textContent.includes('コーヒー')"));
  js(s,"ui","document.getElementById('captions').checked=false;document.getElementById('captions').dispatchEvent(new Event('change'))");Thread.sleep(400);s.onActivity(a->{try{var f=MainActivity.class.getDeclaredField("caption");f.setAccessible(true);assertEquals("",((android.widget.TextView)f.get(a)).getText().toString());}catch(Exception e){throw new RuntimeException(e);}});
  UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).takeScreenshot(new File(InstrumentationRegistry.getInstrumentation().getTargetContext().getExternalFilesDir(null),"android-practice.png"));
 }
 @Test public void actualVideoCaptionShadowAndCue()throws Exception{try(var s=ActivityScenario.launch(MainActivity.class)){prepare(s,true);waitFor(s,"ui","document.querySelectorAll('#lines button').length===3",10000);practice(s);}}
 @Test public void videoPlaybackCaptureProducesJapaneseCaptions()throws Exception{
  var inst=InstrumentationRegistry.getInstrumentation();inst.getUiAutomation().grantRuntimePermission(inst.getTargetContext().getPackageName(),Manifest.permission.RECORD_AUDIO);
  try(var s=ActivityScenario.launch(MainActivity.class)){
   prepare(s,false);assertEquals("0",js(s,"ui","document.querySelectorAll('#lines button').length"));
   js(s,"ui","document.getElementById('language').value='ja'");click(s,"recognize");
   UiDevice device=UiDevice.getInstance(inst);device.wait(Until.hasObject(By.pkg("com.android.systemui")),10000);
   var selector=device.findObject(By.text("A single app"));if(selector!=null){selector.click();var entire=device.wait(Until.findObject(By.text("Entire screen")),3000);if(entire!=null)entire.click();}
   var start=device.wait(Until.findObject(By.res("android:id/button1")),10000);assertNotNull("System capture authorization dialog",start);start.click();
   waitFor(s,"video","!document.querySelector('video').paused&&document.querySelector('video').currentTime>2",30000);
   assertEquals("true",js(s,"video","!document.querySelector('video').muted&&document.querySelector('video').volume>0&&document.querySelector('video').videoWidth>0"));
   waitFor(s,"ui","document.querySelectorAll('#lines button').length>=2",300000);
   String lines=js(s,"ui","document.getElementById('lines').textContent");System.out.println("CAPTURED_VIDEO_CAPTIONS "+lines);assertTrue("Actual app audio becomes Japanese",lines.contains("コーヒー"));
   click(s,"shadow");waitFor(s,"ui","document.getElementById('status').textContent==='轮到你跟读'",20000);
   click(s,"cue");waitFor(s,"ui","document.getElementById('status').textContent==='接下一句'",20000);
   assertEquals("true",js(s,"ui","!document.getElementById('lines').textContent.includes('コーヒー')"));
   click(s,"play");waitFor(s,"ui","!document.getElementById('rating').hidden",20000);
   waitFor(s,"ui","document.getElementById('lines').textContent.includes('コーヒー')",3000);
   System.out.println("CAPTURED_AUDIO_SHADOW_CUE_PASS");
  }
 }
}
