import XCTest
final class PracticeUITests:XCTestCase {
 override func setUp(){super.setUp();continueAfterFailure=false}
 override func tearDown(){
  if testRun?.hasSucceeded == false {let app=XCUIApplication();print("FAILED_APP_UI",app.debugDescription);let shot=XCTAttachment(screenshot:app.screenshot());shot.lifetime = .keepAlways;add(shot)}
  super.tearDown()
 }
 func testHomeAndCollection(){
  let app=XCUIApplication();app.launch();let web=app.webViews.firstMatch
  let create=web.buttons["＋ 新建合集"];XCTAssertTrue(create.waitForExistence(timeout:20));create.tap()
  let name=web.textFields["名称"];XCTAssertTrue(name.waitForExistence(timeout:5));name.tap();name.typeText("QA 视频合集")
  web.buttons["保存"].tap();XCTAssertTrue(web.staticTexts["QA 视频合集"].waitForExistence(timeout:5))
  app.terminate();app.launch();XCTAssertTrue(app.webViews.staticTexts["QA 视频合集"].waitForExistence(timeout:15))
  XCTAssertFalse(app.buttons["播放咖啡馆示例"].exists)
 }

 func testVideoSoundCaptionsShadowAndCue(){verifyVideoPractice(watchFirst:true)}
 func testFirstActionShadowSoundAndCue(){verifyVideoPractice(watchFirst:false)}
 private func verifyVideoPractice(watchFirst:Bool){
  let app=XCUIApplication();app.launchEnvironment["SHENGGE_QA_VIDEO"]="1";app.launch()
  let link=app.webViews.textFields["粘贴视频链接"];XCTAssertTrue(link.waitForExistence(timeout:20));link.tap();link.typeText(watchFirst ? "https://www.youtube.com/watch?v=SGiosvideo1":"https://www.youtube.com/watch?v=SGioscold01")
  app.webViews.buttons["打开视频"].tap()
  let shadow=app.webViews.buttons["跟读"];XCTAssertTrue(shadow.waitForExistence(timeout:20))
  let ready=NSPredicate(format:"enabled == true");expectation(for:ready,evaluatedWith:shadow);waitForExpectations(timeout:20)
  // Verify ordinary playback before asking the native player to seek a sentence.
  // Mobile WebKit may defer decoding a preload-only file until its first play.
  if watchFirst {
  app.webViews.buttons["播放或暂停"].tap()
  let sound=app.staticTexts["qa-video-audit"]
  let audible=NSPredicate { _,_ in
   guard let bytes=sound.label.data(using:.utf8),let d=(try? JSONSerialization.jsonObject(with:bytes)) as? [String:Any] else{return false}
   return (d["time"] as? Double ?? 0)>2.2 && (d["audioPeak"] as? Double ?? 0)>0.001 && (d["paused"] as? Bool)==false
  }
  expectation(for:audible,evaluatedWith:sound);waitForExpectations(timeout:20)
  app.webViews.buttons["播放或暂停"].tap()
  }
  shadow.tap()
  let caption=app.staticTexts["original-caption"]
  let text=NSPredicate(format:"label CONTAINS %@","今日は");expectation(for:text,evaluatedWith:caption);waitForExpectations(timeout:15)
  let gap=app.webViews.staticTexts["轮到你跟读"];XCTAssertTrue(gap.waitForExistence(timeout:15))
  let audit=app.staticTexts["qa-video-audit"]
  let data=try! JSONSerialization.jsonObject(with:Data(audit.label.utf8)) as! [String:Any]
  XCTAssertTrue(data["paused"] as? Bool == true);XCTAssertGreaterThan(data["width"] as? Double ?? 0,0);XCTAssertGreaterThan(data["audioPeak"] as? Double ?? 0,0.001)
  app.webViews.buttons["接话"].tap();XCTAssertTrue(app.webViews.staticTexts["接下一句"].waitForExistence(timeout:15))
  XCTAssertFalse(caption.label.contains("コーヒー"));XCTAssertFalse(app.webViews.buttons.matching(NSPredicate(format:"label CONTAINS %@","コーヒー")).firstMatch.exists)
  app.webViews.buttons["播放或暂停"].tap();XCTAssertTrue(app.webViews.buttons["卡住了"].waitForExistence(timeout:15))
  expectation(for:NSPredicate(format:"label CONTAINS %@","コーヒー"),evaluatedWith:caption);waitForExpectations(timeout:3);app.webViews.buttons["卡住了"].tap()
  let shot=XCTAttachment(screenshot:app.screenshot());shot.lifetime = .keepAlways;add(shot)
 }
}
