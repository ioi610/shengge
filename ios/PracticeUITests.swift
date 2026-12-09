import XCTest
final class PracticeUITests:XCTestCase {
 func testHomeAndCollection(){
  let app=XCUIApplication();app.launch();let web=app.webViews.firstMatch
  let create=web.buttons["＋ 新建合集"];XCTAssertTrue(create.waitForExistence(timeout:20));create.tap()
  let name=web.textFields["名称"];XCTAssertTrue(name.waitForExistence(timeout:5));name.tap();name.typeText("QA 视频合集")
  web.buttons["保存"].tap();XCTAssertTrue(web.staticTexts["QA 视频合集"].waitForExistence(timeout:5))
  app.terminate();app.launch();XCTAssertTrue(app.webViews.staticTexts["QA 视频合集"].waitForExistence(timeout:15))
  XCTAssertFalse(app.buttons["播放咖啡馆示例"].exists)
 }
}
