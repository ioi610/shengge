package app.shengge.mobile;
import android.app.*;import android.content.*;import android.content.pm.ServiceInfo;import android.media.*;import android.media.projection.*;import android.os.*;import org.json.*;import java.io.*;import java.util.*;
public final class CaptureService extends Service {
 interface Listener { void started();void lines(String key,JSONArray rows);void error(String key,String message);void pauseForDecode(Runnable ready);void resumeAfterDecode();double position();boolean playing(); }
 static volatile Listener listener;
 static volatile boolean ready;
 private volatile boolean active;private MediaProjection projection;private AudioRecord audio;private Thread worker;
 public IBinder onBind(Intent i){return null;}
 public int onStartCommand(Intent intent,int flags,int startId){
  if(intent==null){stopSelf();return START_NOT_STICKY;}
  if(active)return START_NOT_STICKY;
  if(checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)!=android.content.pm.PackageManager.PERMISSION_GRANTED){fail(intent.getStringExtra("key"),"音轨采集授权已撤销，请重新授权");return START_NOT_STICKY;}
  var nm=getSystemService(NotificationManager.class);nm.createNotificationChannel(new NotificationChannel("recognition","视频字幕识别",NotificationManager.IMPORTANCE_LOW));
  startForeground(1,new Notification.Builder(this,"recognition").setContentTitle("声格正在识别视频对白").setContentText("只采集声格内的播放音轨").setSmallIcon(android.R.drawable.ic_media_play).build(),ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION);
  String key=intent.getStringExtra("key"),language=intent.getStringExtra("language");
  try{
   projection=getSystemService(MediaProjectionManager.class).getMediaProjection(Activity.RESULT_OK,intent.getParcelableExtra("permission"));
   projection.registerCallback(new MediaProjection.Callback(){public void onStop(){stopSelf();}},new Handler(getMainLooper()));
   var config=new AudioPlaybackCaptureConfiguration.Builder(projection).addMatchingUid(android.os.Process.myUid()).addMatchingUsage(AudioAttributes.USAGE_MEDIA).build();
   audio=new AudioRecord.Builder().setAudioFormat(new AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate(16000).setChannelMask(AudioFormat.CHANNEL_IN_MONO).build()).setBufferSizeInBytes(64000).setAudioPlaybackCaptureConfig(config).build();
   active=true;worker=new Thread(()->capture(key,language),"Shengge-ASR");worker.start();
  }catch(SecurityException e){fail(key,"音轨采集授权已撤销，请重新授权");}catch(Exception e){fail(key,e.getMessage());}
  return START_NOT_STICKY;
 }
 private void capture(String key,String language){long model=0;try{
  File destination=new File(getFilesDir(),"ggml-small-q5_1.bin");
  if(!destination.exists()){File temp=new File(getFilesDir(),"model.tmp");try(InputStream in=getAssets().open("ggml-small-q5_1.bin");OutputStream out=new FileOutputStream(temp)){byte[] buffer=new byte[65536];int n;while((n=in.read(buffer))!=-1)out.write(buffer,0,n);}if(!temp.renameTo(destination))throw new IOException("模型写入失败");}
  model=Whisper.open(destination.getAbsolutePath());if(model==0)throw new IOException("无法加载本机识别模型");
  short[] block=new short[320];ArrayList<Float> samples=new ArrayList<>();int silence=0;boolean speech=false;double origin=0;long silentSince=System.currentTimeMillis();
  if(!active)return;audio.startRecording();ready=true;if(listener!=null)listener.started();
  while(active){int n=audio.read(block,0,block.length);if(n<0)throw new IOException("视频音轨读取失败："+n);Listener l=listener;if(l==null)break;
   if(!l.playing()){samples.clear();speech=false;silence=0;silentSince=System.currentTimeMillis();continue;}
   if(samples.isEmpty())origin=l.position();double energy=0;for(int i=0;i<n;i++)energy+=block[i]*(double)block[i];boolean voiced=Math.sqrt(energy/Math.max(1,n))>160;
   if(voiced){speech=true;silence=0;silentSince=System.currentTimeMillis();}else silence+=n;
   for(int i=0;i<n;i++)samples.add(block[i]/32768f);
   if(!speech&&samples.size()>8000){samples.subList(0,samples.size()-3200).clear();origin=l.position()-200;}
   if(System.currentTimeMillis()-silentSince>20000)throw new IOException("未采集到视频声音；请确认正片有声且网站允许音轨采集");
   if(speech&&(silence>=6400||samples.size()>=128000)){
    audio.stop();final java.util.concurrent.CountDownLatch paused=new java.util.concurrent.CountDownLatch(1);l.pauseForDecode(paused::countDown);if(!paused.await(5,java.util.concurrent.TimeUnit.SECONDS))throw new IOException("播放器暂停超时");
    float[] pcm=new float[samples.size()];for(int i=0;i<pcm.length;i++)pcm[i]=samples.get(i);String raw=Whisper.decode(model,pcm,language==null?"auto":language);
    if(!active)break;if(raw==null)throw new IOException("识别失败，请重试");JSONArray rows=new JSONArray(raw);for(int i=0;i<rows.length();i++){JSONObject line=rows.getJSONObject(i);line.put("startMs",Math.max(0,origin+line.getDouble("startMs")));line.put("endMs",origin+line.getDouble("endMs"));}
    l.lines(key,rows);samples.clear();speech=false;silence=0;silentSince=System.currentTimeMillis();if(active){audio.startRecording();l.resumeAfterDecode();}
   }
  }
 }catch(SecurityException e){if(active)fail(key,"音轨采集授权已撤销，请重新授权");}catch(Exception e){if(active)fail(key,e.getMessage());}finally{Whisper.close(model);if(audio!=null){try{audio.stop();}catch(Exception ignored){}audio.release();audio=null;}stopSelf();}}
 private void fail(String key,String message){if(listener!=null)listener.error(key,message);stopSelf();}
 public void onDestroy(){ready=false;active=false;if(projection!=null){projection.stop();projection=null;}super.onDestroy();}
}
