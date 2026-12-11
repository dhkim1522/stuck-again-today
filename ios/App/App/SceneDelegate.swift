import UIKit
import Capacitor
#if DEBUG && targetEnvironment(simulator)
import WebKit
#endif

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        func showGame(_ controller: GameViewController) {
            window = UIWindow(windowScene: windowScene)
            window?.rootViewController = controller
            window?.makeKeyAndVisible()
            SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
        }

        #if DEBUG && targetEnvironment(simulator)
        if ProcessInfo.processInfo.arguments.contains("--block-web-network") {
            let rules = #"[{"trigger":{"url-filter":"^https?://"},"action":{"type":"block"}}]"#
            WKContentRuleListStore.default().compileContentRuleList(
                forIdentifier: "stuck-again-offline-smoke",
                encodedContentRuleList: rules
            ) { ruleList, error in
                DispatchQueue.main.async {
                    guard let ruleList else {
                        preconditionFailure("Failed to compile offline smoke rule: \(String(describing: error))")
                    }
                    let controller = GameViewController()
                    controller.offlineSmokeRules = ruleList
                    showGame(controller)
                }
            }
            return
        }
        #endif

        showGame(GameViewController())
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}
