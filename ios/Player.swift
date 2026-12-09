import SwiftUI
import WebKit
import NaturalLanguage
struct Line:Codable {var startMs:Double;var endMs:Double;var text:String?}
struct Failure:LocalizedError {let value:String;init(_ v:String){value=v};var errorDescription:String?{value}}
@MainActor final class Player:NSObject,ObservableObject,WKScriptMessageHandler,WKNavigationDelegate,WKUIDelegate {
 #if DEBUG
 @Published var qaAudit=""
 private var qaLast=""
 private func qaLog(_ value:String){if qaFixture != nil && value != qaLast {qaLast=value;NSLog("SHENGGE_MEDIA_QA %@",value)}}
 var qaFixture:URL? {ProcessInfo.processInfo.environment["SHENGGE_QA_VIDEO"]=="1" ? Bundle.main.url(forResource:"demo",withExtension:"html",subdirectory:"PlayerAssets"):nil}
 #endif
 @Published var hasVideo=false
 @Published var fullscreen=false
 @Published var caption=""
 @Published var chinese=""
 @Published var translationID:Int?
 var translationText="",translationSource:String?
 private var key="",generation=0,position=0.0,recognizing=false,siteLanguage=""
 private weak var controlView:WKWebView?
 private let speech=Captions()
 private let store="shengge.mobile.library.v2"
 private let root=Bundle.main.url(forResource:"index",withExtension:"html",subdirectory:"PlayerAssets")!
 lazy var controls:WKWebView=makeControls()
 lazy var web:WKWebView=makeVideo()
 private func makeControls()->WKWebView {
  let config=WKWebViewConfiguration();config.userContentController.add(self,name:"shengge")
  let view=WKWebView(frame:.zero,configuration:config);view.isOpaque=false;view.backgroundColor = .clear;view.scrollView.backgroundColor = .clear;view.navigationDelegate=self;view.uiDelegate=self
  controlView=view
  view.loadFileURL(root,allowingReadAccessTo:root.deletingLastPathComponent());return view
 }
 private func makeVideo()->WKWebView {
  let config=WKWebViewConfiguration();config.allowsInlineMediaPlayback=true;config.mediaTypesRequiringUserActionForPlayback=[]
  let file=Bundle.main.url(forResource:"media",withExtension:"js",subdirectory:"PlayerAssets")!
  let source=(try? String(contentsOf:file,encoding:.utf8)) ?? ""
  config.userContentController.addUserScript(WKUserScript(source:source,injectionTime:.atDocumentEnd,forMainFrameOnly:true,in:.defaultClient))
  let view=WKWebView(frame:.zero,configuration:config);view.navigationDelegate=self;view.uiDelegate=self;return view
 }
 private func allowed(_ url:URL)->Bool {
 #if DEBUG
 if let fixture=qaFixture,url.isFileURL,url.deletingLastPathComponent()==fixture.deletingLastPathComponent(){return true}
 #endif
 return url.scheme=="https" && ["youtube.com","www.youtube.com","m.youtube.com","bilibili.com","www.bilibili.com","m.bilibili.com","accounts.google.com","passport.bilibili.com"].contains(url.host ?? "")}
 func webView(_ view:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void){
  guard let url=action.request.url else{decisionHandler(.cancel);return}
  if view===controlView {decisionHandler(url.isFileURL && url.deletingLastPathComponent()==root.deletingLastPathComponent() ? .allow:.cancel);return}
  decisionHandler(allowed(url)||url.absoluteString=="about:blank" ? .allow:.cancel)
 }
 func webView(_ webView:WKWebView,createWebViewWith configuration:WKWebViewConfiguration,for navigationAction:WKNavigationAction,windowFeatures:WKWindowFeatures)->WKWebView? {if let url=navigationAction.request.url,allowed(url){web.load(URLRequest(url:url))};return nil}
 func webView(_ webView:WKWebView,runJavaScriptConfirmPanelWithMessage message:String,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping(Bool)->Void){
  let alert=UIAlertController(title:"声格",message:message,preferredStyle:.alert);alert.addAction(UIAlertAction(title:"取消",style:.cancel){_ in completionHandler(false)});alert.addAction(UIAlertAction(title:"确认",style:.default){_ in completionHandler(true)})
  guard let host=webView.window?.rootViewController else{completionHandler(false);return};var presenter=host;while let next=presenter.presentedViewController{presenter=next};presenter.present(alert,animated:true)
 }
 private func json(_ value:Any)->String {(try? String(data:JSONSerialization.data(withJSONObject:value,options:[.fragmentsAllowed]),encoding:.utf8)) ?? "null"}
 func reply(_ id:Int,_ value:Any?=nil,_ error:String?=nil){controls.evaluateJavaScript("nativeReply(\(id),\(json(value ?? NSNull())),\(json(error.map { $0 as Any } ?? NSNull())))",completionHandler:nil)}
 private func event(_ value:[String:Any]){controls.evaluateJavaScript("nativeEvent(\(json(value)))",completionHandler:nil)}
 func suspend(){stopSpeech();Task{_ = try? await media(["key":key,"op":"stop"])};event(["type":"suspend"])}
 func stopSpeech(){recognizing=false;speech.stop()}
 private func media(_ args:[String:Any]) async throws -> Any {
  guard args["key"] as? String==key,let url=web.url,allowed(url) else{throw Failure("视频已切换")};let g=generation
  var command=args
  #if DEBUG
  if qaFixture != nil {command["key"]="demo:cafe"}
  #endif
  let raw=try await web.callAsyncJavaScript("return await globalThis.shenggeMedia(command)",arguments:["command":command],in:nil,contentWorld:.defaultClient)
  #if DEBUG
  if qaFixture != nil,let diagnostics=try? await web.evaluateJavaScript("JSON.stringify({time:document.querySelector('video').currentTime,paused:document.querySelector('video').paused,width:document.querySelector('video').videoWidth,audioPeak:window.qaAudioPeak||0,audioContext:window.qaAudioContext?.state,readyState:document.querySelector('video').readyState,seeking:document.querySelector('video').seeking,events:window.qaEvents||[]})") {qaAudit=diagnostics as? String ?? "";qaLog(qaAudit)}
  #endif
  guard g==generation else{throw CancellationError()}
  if let state=raw as? [String:Any]{position=state["position"] as? Double ?? position;siteLanguage=state["language"] as? String ?? siteLanguage}
  return raw ?? NSNull()
 }
 func userContentController(_ userContentController:WKUserContentController,didReceive message:WKScriptMessage){
  guard message.webView===controlView,message.frameInfo.isMainFrame,let origin=message.frameInfo.request.url,origin.isFileURL,origin.deletingLastPathComponent()==root.deletingLastPathComponent(),let m=message.body as? [String:Any],let id=m["id"] as? Int,let op=m["op"] as? String else{return}
  let d=m["data"] as? [String:Any] ?? [:]
  Task {do{switch op {
   case "ready":
    if let bytes=UserDefaults.standard.data(forKey:store),let data=try? JSONSerialization.jsonObject(with:bytes){reply(id,data)}
    else if let old=UserDefaults.standard.data(forKey:"shengge.videos.v1"),let records=try? JSONSerialization.jsonObject(with:old) as? [[String:Any]]{reply(id,["history":records.filter{!($0["videoKey"] as? String ?? "").hasPrefix("demo:")},"collections":[]])}
    else {reply(id,["history":[],"collections":[]])}
   case "save":let bytes=try JSONSerialization.data(withJSONObject:d);guard bytes.count<4_000_000 else{throw Failure("学习记录过大")};UserDefaults.standard.set(bytes,forKey:store);reply(id,true)
   case "open":guard let text=d["url"] as? String,let url=URL(string:text),allowed(url),let videoKey=d["key"] as? String else{throw Failure("视频链接不受支持")};stopSpeech();generation+=1;key=videoKey;siteLanguage="";hasVideo=true;caption="";chinese="";
    #if DEBUG
    if let fixture=qaFixture {web.loadFileURL(fixture,allowingReadAccessTo:fixture.deletingLastPathComponent())}else{web.load(URLRequest(url:url))}
    #else
    web.load(URLRequest(url:url))
    #endif
    reply(id,true)
   case "close":stopSpeech();generation+=1;hasVideo=false;fullscreen=false;key="";web.loadHTMLString("",baseURL:nil);reply(id,true)
   case "media":reply(id,try await media(d))
   case "fullscreen":fullscreen=d["enabled"] as? Bool ?? false;reply(id,true)
   case "caption":caption=d["text"] as? String ?? "";chinese=d["translation"] as? String ?? "";reply(id,true)
   case "recognition-stop":stopSpeech();reply(id,true)
   case "recognition-start":
    guard d["key"] as? String==key else{throw Failure("视频已切换")};let g=generation;let requested=d["language"] as? String ?? "auto"
    let locale=requested=="auto" ? siteLanguage:requested
    guard !locale.isEmpty else{throw Failure("iOS 无法从此视频确认识别语言，请在练习设置中选择后重试")}
    recognizing=true
    try await speech.start(locale:locale,position:{[weak self] in self?.position ?? 0},onLine:{[weak self] line in guard let self,self.recognizing,self.generation==g else{return};self.event(["type":"lines","key":self.key,"lines":[["startMs":line.startMs,"endMs":line.endMs,"text":line.text ?? "","language":locale]]])},onError:{[weak self] error in guard let self,self.generation==g else{return};self.stopSpeech();self.event(["type":"error","key":self.key,"message":error])});reply(id,true)
   case "translate":
    guard #available(iOS 18.0,*) else{throw Failure("本机中文翻译需要 iOS 18 或更新版本")}
    guard translationID==nil else{throw Failure("上一句译文正在生成")};translationText=d["text"] as? String ?? "";guard translationText.count<=4000 else{throw Failure("翻译内容过长")};let lang=d["language"] as? String;translationSource=lang=="auto" ? nil:lang;translationID=id
   default:throw Failure("无效操作")
  }}catch{
  #if DEBUG
  qaLog("ERROR " + op + " " + String(describing:(error as NSError).userInfo))
  #endif
  if op=="recognition-start"{stopSpeech()};reply(id,nil,error.localizedDescription)}}
 }
 func translationFinished(_ id:Int,text:String?,error:String?){if translationID==id{translationID=nil};reply(id,text,error)}
}
