import UIKit
import Capacitor
#if DEBUG && targetEnvironment(simulator)
import WebKit
#endif

final class GameViewController: CAPBridgeViewController {
    #if DEBUG && targetEnvironment(simulator)
    var offlineSmokeRules: WKContentRuleList?

    override func webView(with frame: CGRect, configuration: WKWebViewConfiguration) -> WKWebView {
        if let offlineSmokeRules {
            configuration.userContentController.add(offlineSmokeRules)
            NSLog("GameSmoke: blocked HTTP(S) in the iOS WebView before loading the game")
        }
        return super.webView(with: frame, configuration: configuration)
    }
    #endif

    override func viewDidLoad() {
        super.viewDidLoad()
        guard let webView else { return }

        // Leave the system areas outside the game's viewport and touch targets.
        let container = UIView()
        container.backgroundColor = UIColor(red: 13.0 / 255, green: 11.0 / 255, blue: 26.0 / 255, alpha: 1)
        view = container
        container.addSubview(webView)
        webView.translatesAutoresizingMaskIntoConstraints = false

        let safeArea = container.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            webView.topAnchor.constraint(equalTo: safeArea.topAnchor),
            webView.bottomAnchor.constraint(equalTo: safeArea.bottomAnchor),
            webView.leadingAnchor.constraint(equalTo: safeArea.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: safeArea.trailingAnchor),
        ])
    }
}
