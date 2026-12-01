import XCTest
final class PracticeUITests: XCTestCase {
    func testDemoAndVideoHistory() {
        let app=XCUIApplication();app.launch()
        let sample=app.buttons["播放咖啡馆示例"]
        XCTAssertTrue(sample.waitForExistence(timeout:15));sample.tap()
        let shadow=app.buttons["跟读"]
        let enabled=NSPredicate(format:"enabled == true")
        let loaded=expectation(for:enabled,evaluatedWith:shadow)
        wait(for:[loaded],timeout:30)
        let surface=app.webViews.firstMatch
        let before=surface.frame.height
        app.buttons["player-fullscreen"].tap()
        let exit=app.buttons["player-fullscreen"]
        XCTAssertTrue(exit.waitForExistence(timeout:5))
        expectation(for:NSPredicate { _,_ in surface.frame.height > before+25 },evaluatedWith:surface)
        waitForExpectations(timeout:8)
        XCUIDevice.shared.orientation = .landscapeLeft
        defer { XCUIDevice.shared.orientation = .portrait }
        let expanded=NSPredicate { _,_ in
            surface.frame.width > surface.frame.height && surface.frame.width > app.frame.width*0.8
        }
        expectation(for:expanded,evaluatedWith:surface)
        waitForExpectations(timeout:12)
        shadow.tap()
        XCTAssertTrue(app.buttons["退出练习"].exists)
        exit.tap()
        XCUIDevice.shared.orientation = .portrait
        XCTAssertEqual(app.buttons["player-fullscreen"].label,"全屏")
        XCTAssertTrue(app.buttons["退出练习"].waitForExistence(timeout:8))
        app.buttons["返回视频列表"].tap()
        XCTAssertFalse(sample.exists)
        XCTAssertEqual(app.buttons.containing(.staticText,identifier:"駅前のカフェ").count,1)
    }
}
