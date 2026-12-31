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

    // 아래 둘은 엔딩 직전 저장이 들어 있는 기기에서 돌린다(없으면 건너뛴다). 재현 방법은 handoff/features/app-refresh.md.
    /// 엔딩 카드 → 공유 창 「이미지 저장」 → 사진 권한. TEST_RUNNER_PHOTO_PERMISSION=allow|deny 로 고르고, 권한을 처음 묻는 상태에서 돌린다
    func testEndingCardSaveToPhotos() throws {
        continueAfterFailure = false
        let allow = (ProcessInfo.processInfo.environment["PHOTO_PERMISSION"] ?? "allow") != "deny"
        try openEndingCard()
        tap("카드 공유")
        let save = shareSheetItem("이미지 저장")
        XCTAssertTrue(save.waitForExistence(timeout: 15), "Missing share item: 이미지 저장")
        attach("ending-share-sheet")
        save.tap()

        let alert = permissionAlert()
        XCTAssertTrue(alert.waitForExistence(timeout: 15), "Missing photo permission alert")
        print("PHOTO-ALERT: \(alert.label) | \(alert.staticTexts.allElementsBoundByIndex.map(\.label)) | \(alert.buttons.allElementsBoundByIndex.map(\.label))")
        attach("photo-permission")
        let labels = allow ? ["허용", "Allow"] : ["허용 안 함", "Don’t Allow", "Don't Allow"]
        let choice = alert.buttons.matching(NSPredicate(format: "label IN %@", labels)).firstMatch
        XCTAssertTrue(choice.exists, "Missing permission button: \(labels)")
        choice.tap()

        checkEndingAfterShare(allow ? "photo-allowed" : "photo-denied")
    }

    /// 공유 창을 닫고 다시 공유해도 공유 창이 다시 뜨고 엔딩 버튼이 그대로인가
    func testEndingCardShareCancelThenShareAgain() throws {
        continueAfterFailure = false
        try openEndingCard()
        for round in 1...2 {
            tap("카드 공유")
            XCTAssertTrue(shareSheet().waitForExistence(timeout: 15), "Share sheet did not open (\(round))")
            attach("share-sheet-\(round)")
            closeShareSheet()
            XCTAssertTrue(shareSheet().waitForNonExistence(timeout: 10), "Share sheet did not close (\(round))")
            checkEndingAfterShare("share-cancelled-\(round)")
        }
    }

    private func openEndingCard() throws {
        app.launchArguments = []
        app.launch()
        let resume = element("이어하기")
        guard resume.waitForExistence(timeout: 15) else { throw XCTSkip("Needs a save that opens on the ending") }
        resume.tap()
        tap("일대기 보기")
        tap("주식 성적 보기")
        XCTAssertTrue(element("카드 공유").waitForExistence(timeout: 30), "Ending card did not become ready")
        attach("ending-card")
    }

    /// 공유가 끝나거나 닫힌 뒤: 앱이 살아 있고, 엔딩 카드 버튼이 다시 누를 수 있는 「카드 공유」이며 「일대기」·「완료」가 남고 오류 문구가 없다
    private func checkEndingAfterShare(_ screenshotName: String) {
        // 실패해도 결과 화면이 남도록 버튼이 자리 잡으면 먼저 찍는다
        let settled = element("카드 공유").waitForExistence(timeout: 15) || element("다시 시도").exists
        attach(screenshotName)
        XCTAssertTrue(settled && element("카드 공유").exists, "Ending button is not 카드 공유")
        XCTAssertEqual(app.state, .runningForeground)
        XCTAssertFalse(containingText("카드를 만들지 못했어요").exists)
        XCTAssertFalse(element("다시 시도").exists)
        XCTAssertTrue(element("일대기").exists, "Ending button 일대기 is missing")
        XCTAssertTrue(element("완료").exists, "Ending button 완료 is missing")
    }

    /// 공유 창은 웹뷰 밖, 앱 안에 뜬다
    private func shareSheetItem(_ label: String) -> XCUIElement {
        app.descendants(matching: .any).matching(NSPredicate(format: "label == %@ AND NOT (elementType == %d)", label, XCUIElement.ElementType.webView.rawValue)).firstMatch
    }

    /// 공유 창 전체. 보이는 항목은 실행마다 순서가 달라 항목 대신 목록 자체로 연 것과 닫힌 것을 본다
    private func shareSheet() -> XCUIElement {
        app.otherElements["ActivityListView"]
    }

    /// 사진 권한 창은 시스템(SpringBoard)이나 앱 쪽에 뜬다
    private func permissionAlert() -> XCUIElement {
        let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        let deadline = Date().addingTimeInterval(15)
        while Date() < deadline {
            if springboard.alerts.firstMatch.exists { return springboard.alerts.firstMatch }
            if app.alerts.firstMatch.exists { return app.alerts.firstMatch }
            Thread.sleep(forTimeInterval: 0.5)
        }
        return springboard.alerts.firstMatch
    }

    private func closeShareSheet() {
        // iOS 27 공유 창은 바깥의 닫기 영역을 누르면 닫힌다
        let dismiss = app.descendants(matching: .any)["PopoverDismissRegion"]
        if dismiss.exists {
            dismiss.tap()
            return
        }
        let labels = ["닫기", "Close"]
        let inPage = app.webViews.firstMatch.buttons.matching(NSPredicate(format: "label IN %@", labels)).allElementsBoundByIndex.map(\.frame)
        let close = app.buttons.matching(NSPredicate(format: "label IN %@", labels)).allElementsBoundByIndex
            .first { $0.isHittable && !inPage.contains($0.frame) }
        if let close {
            close.tap()
        } else {
            print("SHARE-SHEET: \(app.debugDescription)")
            let start = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.45))
            start.press(forDuration: 0.1, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.98)))
        }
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
