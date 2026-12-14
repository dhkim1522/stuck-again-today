import XCTest

final class GameSmokeUITests: XCTestCase {
    private let app = XCUIApplication(bundleIdentifier: "com.dhplay.stuckagaintoday.debug")
    private let wardrobe = "밤갈색 머리, 정장 재킷, 연청바지, 주황 비니"

    func testOfflineFirstMorningAndColdResume() {
        continueAfterFailure = false
        app.launchArguments = ["--block-web-network"]
        app.launch()

        let start = element("게임 시작")
        XCTAssertTrue(start.waitForExistence(timeout: 15), "The app needs a fresh test install")
        attach("1-lobby")
        start.tap()

        let name = app.textFields["이름"].firstMatch
        XCTAssertTrue(name.waitForExistence(timeout: 10))
        name.tap()
        name.typeText("iOSQA")
        attach("2-name")
        tap("시작하기")
        tap("건너뛰기")
        tap("머리")
        tap("밤갈색 머리")
        tap("상의")
        tap("정장 재킷")
        tap("하의")
        tap("연청바지")
        tap("액세서리")
        tap("주황 비니")
        XCTAssertTrue(wardrobePreview().waitForExistence(timeout: 10))
        attach("3-appearance")
        tap("시작하기")

        checkMorning("4-first-morning")
        XCUIDevice.shared.press(.home)
        app.activate()
        XCTAssertTrue(containingText("4,975,000").waitForExistence(timeout: 10))
        attach("5-foreground")
        app.terminate()
        XCTAssertEqual(app.state, .notRunning)
        app.launch()
        XCTAssertTrue(containingText("iOSQA").waitForExistence(timeout: 15))
        XCTAssertTrue(containingText("1월 12일").exists)
        attach("6-return-lobby")
        tap("이어하기")
        checkMorning("7-restored-morning")

        app.terminate()
        app.launchArguments = []
        app.launch()
        XCTAssertTrue(containingText("iOSQA").waitForExistence(timeout: 15))
        tap("이어하기")
        checkMorning("8-standard-launch")
    }

    private func checkMorning(_ screenshotName: String) {
        XCTAssertTrue(element("출근하기").waitForExistence(timeout: 15))
        XCTAssertTrue(containingText("1월 12일").exists)
        attach(screenshotName)
        tap("메뉴")
        XCTAssertTrue(wardrobePreview().waitForExistence(timeout: 10))
        tap("내 모습")
        XCTAssertTrue(wardrobePreview().waitForExistence(timeout: 10))
        attach(screenshotName + "-wardrobe")
        tap("닫기")
        tap("자산")
        XCTAssertTrue(containingText("4,975,000").waitForExistence(timeout: 10))
        attach(screenshotName + "-assets")
    }

    private func tap(_ label: String) {
        let control = element(label)
        XCTAssertTrue(control.waitForExistence(timeout: 15), "Missing action: \(label)")
        control.tap()
    }

    private func element(_ label: String) -> XCUIElement {
        app.webViews.firstMatch.descendants(matching: .any)
            .matching(NSPredicate(format: "label == %@ AND enabled == true", label)).firstMatch
    }

    private func containingText(_ text: String) -> XCUIElement {
        app.webViews.firstMatch.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", text)).firstMatch
    }

    private func wardrobePreview() -> XCUIElement {
        app.webViews.firstMatch.descendants(matching: .any)
            .matching(NSPredicate(format: "label == %@", wardrobe)).firstMatch
    }

    private func attach(_ name: String) {
        let attachment = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }
}
