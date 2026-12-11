import UIKit
import Capacitor

final class GameViewController: CAPBridgeViewController {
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
