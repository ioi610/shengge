import SwiftUI
import WebKit
import Translation
@main struct ShenggeApp:App {
 @StateObject private var player=Player()
 @Environment(\.scenePhase) var phase
 var body:some Scene {WindowGroup {Group{if #available(iOS 18.0,*){TranslatedPlayer(p:player)}else{PlayerView(p:player)}}.preferredColorScheme(.dark).onChange(of:phase){value in if value == .background{player.suspend()}}}}
}
struct VideoSurface:UIViewRepresentable {
 let web:WKWebView
 func makeUIView(context:Context)->WKWebView{web}
 func updateUIView(_ uiView:WKWebView,context:Context){}
}
struct PlayerView:View {
 @ObservedObject var p:Player
 @ViewBuilder private var video:some View {VideoSurface(web:p.web).overlay(alignment:.bottom){VStack(spacing:3){Text(p.caption).fontWeight(.semibold).accessibilityIdentifier("original-caption");if !p.chinese.isEmpty{Text(p.chinese).font(.subheadline)}}.foregroundStyle(.white).shadow(color:.black,radius:3).padding(8).padding(.bottom,p.fullscreen ? 170:0).allowsHitTesting(false)}}
 var body:some View {GeometryReader{g in
  if p.fullscreen && p.hasVideo {ZStack(alignment:.bottom){video.frame(width:g.size.width,height:g.size.height);VideoSurface(web:p.controls).frame(height:170)}}
  else {VStack(spacing:0){if p.hasVideo{video.frame(height:min(g.size.width*9/16,g.size.height*0.52))};VideoSurface(web:p.controls)}}
 }.background(Color(red:0.06,green:0.07,blue:0.09)).statusBarHidden(p.fullscreen)
 #if DEBUG
 .overlay(alignment:.topLeading){if p.qaFixture != nil {Text(p.qaAudit).font(.system(size:1)).accessibilityIdentifier("qa-video-audit").allowsHitTesting(false)}}
 #endif
 }
}
@available(iOS 18.0,*) struct TranslatedPlayer:View {
 @ObservedObject var p:Player
 @State private var configuration:TranslationSession.Configuration?
 var body:some View {PlayerView(p:p).translationTask(configuration){session in
  guard let id=p.translationID else{return};let text=p.translationText
  do {let result=try await session.translate(text);p.translationFinished(id,text:result.targetText,error:nil)}catch{p.translationFinished(id,text:nil,error:error.localizedDescription)}
 }.onChange(of:p.translationID){_,id in
  guard id != nil else{return}
  let source=p.translationSource.map{Locale.Language(identifier:$0)}
  let next=TranslationSession.Configuration(source:source,target:Locale.Language(identifier:"zh"))
  if configuration==next{configuration?.invalidate()}else{configuration=next}
 }}
}
