package app.shengge.mobile;
import android.Manifest;import android.app.*;import android.content.*;import android.content.pm.PackageManager;import android.graphics.Color;import android.media.projection.MediaProjectionManager;import android.net.Uri;import android.os.*;import android.view.*;import android.webkit.*;import android.widget.*;import androidx.webkit.WebViewAssetLoader;import org.json.*;import java.io.*;import java.nio.charset.StandardCharsets;import com.google.mlkit.nl.translate.*;import com.google.mlkit.nl.languageid.*;import com.google.mlkit.common.model.DownloadConditions;
public final class MainActivity extends androidx.activity.ComponentActivity implements CaptureService.Listener {
 private WebView video,ui;private FrameLayout root;private LinearLayout layout;private FrameLayout surface;private TextView caption;private String key="",language="auto",mediaScript;private long permissionRequest=-1,captureRequest=-1;private boolean fullscreen=false,recognizing=false;private volatile boolean playing=false;private volatile double position=0;private int generation=0;private Translator translator;private String translationLanguage="";private final Handler handler=new Handler(Looper.getMainLooper());
 private static final String LOCAL="https://appassets.androidplatform.net/assets/player/index.html";
 protected void onCreate(Bundle state){super.onCreate(state);
  getOnBackPressedDispatcher().addCallback(this,new androidx.activity.OnBackPressedCallback(true){public void handleOnBackPressed(){if(fullscreen){setFullscreen(false);event(object("type","fullscreen","enabled",false));}else if(!key.isEmpty())ui.evaluateJavascript("document.getElementById('home').click()",null);else{setEnabled(false);getOnBackPressedDispatcher().onBackPressed();}}});getWindow().setStatusBarColor(Color.rgb(16,18,23));getWindow().setNavigationBarColor(Color.rgb(16,18,23));
  layout=new LinearLayout(this);layout.setOrientation(LinearLayout.VERTICAL);layout.setBackgroundColor(Color.rgb(16,18,23));root=new FrameLayout(this);root.addView(layout,new FrameLayout.LayoutParams(-1,-1));setContentView(root);
  layout.setOnApplyWindowInsetsListener((v,insets)->{var bars=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());layout.setPadding(bars.left,bars.top,bars.right,bars.bottom);return insets;});
  surface=new FrameLayout(this);video=new WebView(this);surface.addView(video,new FrameLayout.LayoutParams(-1,-1));caption=new TextView(this);caption.setTextColor(Color.WHITE);caption.setTextSize(18);caption.setGravity(Gravity.CENTER);caption.setShadowLayer(4,0,1,Color.BLACK);caption.setPadding(14,8,14,8);FrameLayout.LayoutParams cap=new FrameLayout.LayoutParams(-1,-2,Gravity.BOTTOM);surface.addView(caption,cap);layout.addView(surface,new LinearLayout.LayoutParams(-1,0));surface.setVisibility(View.GONE);
  ui=new WebView(this);ui.setBackgroundColor(Color.TRANSPARENT);layout.addView(ui,new LinearLayout.LayoutParams(-1,0,1));configure(video);configure(ui);
  try{mediaScript=readAsset("player/media.js");}catch(Exception e){throw new IllegalStateException(e);}
  var assets=new WebViewAssetLoader.Builder().addPathHandler("/assets/",new WebViewAssetLoader.AssetsPathHandler(this)).build();
  ui.setWebViewClient(new WebViewClient(){public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){return assets.shouldInterceptRequest(r.getUrl());}public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return !r.getUrl().toString().equals(LOCAL);} });
  ui.addJavascriptInterface(new Object(){@JavascriptInterface public void postMessage(String message){handler.post(()->dispatch(message));}},"Shengge");
  ui.setWebChromeClient(new WebChromeClient(){public boolean onJsConfirm(WebView view,String url,String message,JsResult result){new AlertDialog.Builder(MainActivity.this).setMessage(message).setNegativeButton("取消",(d,w)->result.cancel()).setPositiveButton("确认",(d,w)->result.confirm()).setOnCancelListener(d->result.cancel()).show();return true;}});
  video.setWebViewClient(new WebViewClient(){public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){return !allowed(request.getUrl().toString());}public void onPageFinished(WebView view,String url){if(allowed(url))view.evaluateJavascript(mediaScript,null);} });
  video.setWebChromeClient(new WebChromeClient(){public void onPermissionRequest(PermissionRequest request){request.deny();}public boolean onCreateWindow(WebView view,boolean dialog,boolean gesture,Message result){return false;}});
  CookieManager.getInstance().setAcceptCookie(true);CookieManager.getInstance().setAcceptThirdPartyCookies(video,true);CaptureService.listener=this;ui.loadUrl(LOCAL);
 }
 private void configure(WebView v){var s=v.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setMediaPlaybackRequiresUserGesture(false);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setSupportMultipleWindows(false);}
 private String readAsset(String name)throws IOException{try(InputStream in=getAssets().open(name)){ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] bytes=new byte[8192];int n;while((n=in.read(bytes))!=-1)out.write(bytes,0,n);return out.toString("UTF-8");}}
 private boolean allowed(String url){try{Uri u=Uri.parse(url);return "https".equals(u.getScheme())&&java.util.Set.of("youtube.com","www.youtube.com","m.youtube.com","bilibili.com","www.bilibili.com","m.bilibili.com","accounts.google.com","passport.bilibili.com").contains(u.getHost());}catch(Exception e){return false;}}
 private void reply(long id,Object value,String error){ui.evaluateJavascript("nativeReply("+id+","+(value==null?"null":(value instanceof String?JSONObject.quote((String)value):value.toString()))+","+(error==null?"null":JSONObject.quote(error))+")",null);}
 private void event(JSONObject value){ui.evaluateJavascript("nativeEvent("+value+")",null);}
 private JSONObject object(Object... pairs){JSONObject o=new JSONObject();try{for(int i=0;i<pairs.length;i+=2)o.put((String)pairs[i],pairs[i+1]);}catch(Exception ignored){}return o;}
 private void dispatch(String message){long id=-1;try{if(message.length()>4_000_000)throw new Exception("请求过大");JSONObject m=new JSONObject(message),d=m.optJSONObject("data");if(d==null)d=new JSONObject();id=m.getLong("id");final long request=id;
  switch(m.getString("op")){
   case "ready": {String stored=getPreferences(0).getString("library","{\"history\":[],\"collections\":[]}");reply(id,new JSONObject(stored),null);break;}
   case "save": if(!getPreferences(0).edit().putString("library",d.toString()).commit())throw new IOException("学习记录保存失败");reply(id,true,null);break;
   case "open": {String url=d.getString("url");if(!allowed(url))throw new Exception("视频链接不受支持");stopCapture();generation++;key=d.getString("key");caption.setText("");surface.setVisibility(View.VISIBLE);resize();video.loadUrl(url);reply(id,true,null);break;}
   case "close": stopCapture();generation++;key="";video.loadUrl("about:blank");surface.setVisibility(View.GONE);setFullscreen(false);reply(id,true,null);break;
   case "caption": caption.setText(d.optString("text")+(d.optString("translation").isEmpty()?"":"\n"+d.optString("translation")));reply(id,true,null);break;
   case "fullscreen": setFullscreen(d.getBoolean("enabled"));reply(id,true,null);break;
   case "media": if(!d.optString("key").equals(key)||!allowed(video.getUrl()))throw new Exception("视频已切换");executeMedia(d,(value,error)->reply(request,value,error));break;
   case "recognition-stop": if(d.optBoolean("retain",false)&&CaptureService.ready)recognizing=false;else stopCapture();reply(id,true,null);break;
   case "recognition-start": {if(!d.optString("key").equals(key))throw new Exception("视频已切换");if(permissionRequest!=-1)throw new Exception("请先完成系统授权");if(CaptureService.ready&&language.equals(d.optString("language","auto"))){recognizing=true;reply(id,true,null);break;}stopCapture();language=d.optString("language","auto");permissionRequest=id;if(checkSelfPermission(Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED)requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},41);else requestCapture();break;}
   case "translate": translate(id,d.getString("text"),d.optString("language","auto"));break;
   default:throw new Exception("无效的操作");
  }
 }catch(Exception e){reply(id,null,e.getMessage());}}
 interface MediaResult{void done(JSONObject value,String error);}
 private void executeMedia(JSONObject data,MediaResult callback){int g=generation;
  // evaluateJavascript does not await promises. Poll a private, per-request result slot.
  String slot="__sg_native_"+java.util.UUID.randomUUID().toString().replace("-","");
  video.evaluateJavascript("Promise.resolve().then(()=>typeof globalThis.shenggeMedia==='function'?globalThis.shenggeMedia("+data+"):{ready:false}).then(value=>globalThis['"+slot+"']={value},e=>globalThis['"+slot+"']={error:String(e.message||e)})",null);
  pollResult(slot,g,SystemClock.elapsedRealtime(),callback);
 }
 private void pollResult(String slot,int g,long start,MediaResult callback){if(g!=generation){callback.done(null,"视频已切换");return;}if(SystemClock.elapsedRealtime()-start>20000){callback.done(null,"播放器操作超时");return;}
  video.evaluateJavascript("(()=>{const r=globalThis['"+slot+"'];if(r)delete globalThis['"+slot+"'];return r||null})()",raw->{try{if(raw==null||raw.equals("null")){handler.postDelayed(()->pollResult(slot,g,start,callback),30);return;}JSONObject r=new JSONObject(raw);if(r.has("error")){callback.done(null,r.getString("error"));return;}JSONObject value=r.optJSONObject("value");if(value!=null){position=value.optDouble("position",position);playing=!value.optBoolean("paused",!playing);}callback.done(value,null);}catch(Exception e){callback.done(null,e.getMessage());}});
 }
 private void requestCapture(){startActivityForResult(getSystemService(MediaProjectionManager.class).createScreenCaptureIntent(),42);}
 public void onRequestPermissionsResult(int r,String[] p,int[] grants){super.onRequestPermissionsResult(r,p,grants);if(r==41){if(grants.length>0&&grants[0]==PackageManager.PERMISSION_GRANTED)requestCapture();else{reply(permissionRequest,null,"需允许音轨采集；声格不会录制麦克风");permissionRequest=-1;}}}
 protected void onActivityResult(int r,int code,Intent data){super.onActivityResult(r,code,data);if(r!=42)return;long id=permissionRequest;permissionRequest=-1;if(code!=RESULT_OK||data==null){reply(id,null,"已取消音轨采集");return;}Intent service=new Intent(this,CaptureService.class).putExtra("permission",data).putExtra("key",key).putExtra("language",language);recognizing=true;captureRequest=id;startForegroundService(service);}
 private void stopCapture(){if(captureRequest!=-1){reply(captureRequest,null,"识别已取消");captureRequest=-1;}recognizing=false;stopService(new Intent(this,CaptureService.class));}
 private void setFullscreen(boolean enabled){
 if(fullscreen==enabled)return;fullscreen=enabled;
 if(enabled){layout.removeView(surface);layout.removeView(ui);layout.setVisibility(View.GONE);root.addView(surface,new FrameLayout.LayoutParams(-1,-1));root.addView(ui,new FrameLayout.LayoutParams(-1,(int)(170*getResources().getDisplayMetrics().density),Gravity.BOTTOM));getWindow().getInsetsController().hide(WindowInsets.Type.systemBars());}
 else{root.removeView(surface);root.removeView(ui);layout.addView(surface,new LinearLayout.LayoutParams(-1,0));layout.addView(ui,new LinearLayout.LayoutParams(-1,0,1));layout.setVisibility(View.VISIBLE);getWindow().getInsetsController().show(WindowInsets.Type.systemBars());}
 FrameLayout.LayoutParams cap=(FrameLayout.LayoutParams)caption.getLayoutParams();cap.bottomMargin=enabled?(int)(170*getResources().getDisplayMetrics().density):0;caption.setLayoutParams(cap);resize();
}
 private void resize(){if(fullscreen)return;int height=getResources().getDisplayMetrics().heightPixels;surface.setLayoutParams(new LinearLayout.LayoutParams(-1,(int)Math.min(height*.52,getResources().getDisplayMetrics().widthPixels*9.0/16)));}
 public void onConfigurationChanged(android.content.res.Configuration config){super.onConfigurationChanged(config);resize();}

 private void translate(long id,String text,String source){if(text.length()>4000){reply(id,null,"译文内容过长");return;}if(source.equals("auto")){var detector=LanguageIdentification.getClient();detector.identifyLanguage(text).addOnSuccessListener(code->{detector.close();translate(id,text,code);}).addOnFailureListener(e->{detector.close();reply(id,null,e.getMessage());});return;}String lang=TranslateLanguage.fromLanguageTag(source);if(lang==null){reply(id,null,"无法确认原文语言，请手动选择");return;}if(lang.equals(TranslateLanguage.CHINESE)){reply(id,text,null);return;}if(translator==null||!translationLanguage.equals(lang)){if(translator!=null)translator.close();translator=Translation.getClient(new TranslatorOptions.Builder().setSourceLanguage(lang).setTargetLanguage(TranslateLanguage.CHINESE).build());translationLanguage=lang;}final Translator t=translator;t.downloadModelIfNeeded(new DownloadConditions.Builder().build()).addOnSuccessListener(v->t.translate(text).addOnSuccessListener(result->reply(id,result,null)).addOnFailureListener(e->reply(id,null,e.getMessage()))).addOnFailureListener(e->reply(id,null,"中文语言包下载失败，请联网重试"));}
 public void started(){handler.post(()->{if(captureRequest!=-1){reply(captureRequest,true,null);captureRequest=-1;}});}
 public void lines(String sourceKey,JSONArray rows){handler.post(()->{if(recognizing&&sourceKey.equals(key))event(object("type","lines","key",key,"lines",rows));});}
 public void error(String sourceKey,String message){handler.post(()->{if(sourceKey.equals(key)){if(captureRequest!=-1){reply(captureRequest,null,message);captureRequest=-1;}recognizing=false;event(object("type","error","key",key,"message",message));}});}
 public double position(){return position;}public boolean playing(){return playing&&recognizing;}
 public void pauseForDecode(Runnable ready){handler.post(()->executeMedia(object("key",key,"op","stop"),(v,e)->ready.run()));}
 public void resumeAfterDecode(){}
 protected void onPause(){super.onPause();if(permissionRequest==-1){stopCapture();video.onPause();event(object("type","suspend"));}}
 protected void onResume(){super.onResume();if(video!=null)video.onResume();}
 protected void onDestroy(){stopCapture();CaptureService.listener=null;if(translator!=null)translator.close();handler.removeCallbacksAndMessages(null);video.destroy();ui.destroy();super.onDestroy();}
}
