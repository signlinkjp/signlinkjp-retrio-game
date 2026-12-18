import UIKit
import WebKit
import Capacitor
import Foundation
import AVFoundation
import Photos

/* RETRIO — iOS entry point.
 *
 * Same shape as the other Sign Link apps: one Capacitor bridge view controller
 * registers the photo plugin itself, so a missing class is a build error instead
 * of a dead button. The web build (www/) knows only `window.RetrioNative`
 * (saveImage / shareImage); the browser keeps using navigator.share and <a download>.
 *
 * Camera: WKWebView's getUserMedia on iOS 15+ uses NSCameraUsageDescription
 * (Info.plist) and Capacitor grants the media-capture prompt in its WKUIDelegate.
 * Audio: the MUSIC PACK plays local files; a .playback session lets it out of
 * the silent switch. No StoreKit product exists yet — no purchases in v1.0.0.
 */

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        RetrioAudio.activate()
        return true
    }

    func applicationWillResignActive(_ application: UIApplication) {
        RetrioAudio.deactivate()
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        RetrioAudio.deactivate()
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        RetrioAudio.activate()
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        RetrioAudio.activate()
    }

    func application(_ app: UIApplication, open url: URL,
                     options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        return ApplicationDelegateProxy.shared.application(app, open: url, options: options)
    }

    func application(_ application: UIApplication, continue userActivity: NSUserActivity,
                     restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
        return ApplicationDelegateProxy.shared.application(application, continue: userActivity,
                                                          restorationHandler: restorationHandler)
    }

    func application(_ application: UIApplication,
                     configurationForConnecting connectingSceneSession: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "Default Configuration",
                                          sessionRole: connectingSceneSession.role)
        config.delegateClass = SceneDelegate.self
        return config
    }
}

/* MUSIC PACK playback: .playback lets the user's own music out of the silent
   switch; .mixWithOthers keeps other audio alive. */
enum RetrioAudio {
    static func activate() {
        _ = activateOnce()
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.18) { _ = activateOnce() }
    }

    @discardableResult
    static func activateOnce() -> Bool {
        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.playback, mode: .default, options: [.mixWithOthers])
            try session.setActive(true)
            return true
        } catch {
            NSLog("RETRIO: AVAudioSession setup failed: \(error)")
            return false
        }
    }

    static func deactivate() {
        do {
            try AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
        } catch {
            NSLog("RETRIO: AVAudioSession deactivate failed: \(error)")
        }
    }
}

/// The bridge this app actually runs. SceneDelegate makes it the root.
final class RetrioBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(RetrioPhotoPlugin())

        guard let web = webView else { return }
        // The console is a fixed 3-screen shell; the only scrolling is inside dialogs.
        web.scrollView.pinchGestureRecognizer?.isEnabled = false
        web.scrollView.bounces = false
        web.scrollView.alwaysBounceVertical = false
        web.pageZoom = 1.0
        web.allowsLinkPreview = false
        web.allowsBackForwardNavigationGestures = false
        if #available(iOS 16.4, *) {
            web.isInspectable = false
        }
        #if DEBUG
        if #available(iOS 16.4, *) { web.isInspectable = true }
        #endif
        // window.RetrioNative must exist before camera.js runs.
        web.configuration.userContentController.addUserScript(RetrioNativeBridge.userScript())
    }
}

/* window.RetrioNative — the bridge for "端末へ保存／共有" inside the app.
   Every method resolves to a plain object; failures fall back to the web path. */
enum RetrioNativeBridge {
    static let version = "ios-1.0.0"

    static func userScript() -> WKUserScript {
        let js = """
        (function () {
          if (window.RetrioNative) { return; }
          var VERSION = '\(version)';
          function plugin() {
            var cap = window.Capacitor;
            return (cap && cap.Plugins && cap.Plugins.RetrioPhoto) ? cap.Plugins.RetrioPhoto : null;
          }
          function call(name, args) {
            var p = plugin();
            if (!p || typeof p[name] !== 'function') {
              return Promise.reject(new Error('photo plugin unavailable'));
            }
            try { return Promise.resolve(p[name](args || {})); }
            catch (e) { return Promise.reject(e); }
          }
          function failure(e) { return String((e && e.message) || e || ''); }
          window.RetrioNative = {
            version: VERSION,
            saveImage: function (base64, filename) {
              return call('saveImage', { base64: String(base64 || ''),
                                         filename: String(filename || 'retro-x-pixel.png') })
                .then(function (r) {
                  return { saved: !!(r && r.saved), denied: !!(r && r.denied),
                           error: (r && r.error) || '' };
                })
                .catch(function (e) { return { saved: false, denied: false, error: failure(e) }; });
            },
            shareImage: function (base64, filename) {
              return call('shareImage', { base64: String(base64 || ''),
                                          filename: String(filename || 'retro-x-pixel.png') })
                .then(function (r) {
                  return { shared: !!(r && r.shared), error: (r && r.error) || '' };
                })
                .catch(function (e) { return { shared: false, error: String((e && e.message) || 'error') }; });
            }
          };
        })();
        """
        return WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true)
    }
}

/* Pixel photo → Photos library / share sheet.
 * Only base64 PNG bytes from the page's own canvas are accepted; nothing is uploaded. */
@objc(RetrioPhotoPlugin)
public class RetrioPhotoPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "RetrioPhotoPlugin"
    public let jsName = "RetrioPhoto"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "saveImage", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "shareImage", returnType: CAPPluginReturnPromise)
    ]

    private func decode(_ call: CAPPluginCall) -> (UIImage, String)? {
        guard let base64 = call.getString("base64"), !base64.isEmpty,
              let data = Data(base64Encoded: base64, options: .ignoreUnknownCharacters),
              let image = UIImage(data: data) else { return nil }
        let raw = call.getString("filename") ?? "retro-x-pixel.png"
        let safe = raw.replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: ":", with: "_")
            .replacingOccurrences(of: "..", with: "_")
        return (image, safe.isEmpty ? "retro-x-pixel.png" : safe)
    }

    @objc public func saveImage(_ call: CAPPluginCall) {
        guard let (image, _) = decode(call) else {
            call.resolve(["saved": false, "error": "invalid image"])
            return
        }
        PHPhotoLibrary.requestAuthorization(for: .addOnly) { status in
            guard status == .authorized || status == .limited else {
                call.resolve(["saved": false, "denied": true])
                return
            }
            PHPhotoLibrary.shared().performChanges({
                PHAssetChangeRequest.creationRequestForAsset(from: image)
            }) { success, error in
                if success {
                    call.resolve(["saved": true])
                } else {
                    call.resolve(["saved": false,
                                  "error": error?.localizedDescription ?? "save failed"])
                }
            }
        }
    }

    @objc public func shareImage(_ call: CAPPluginCall) {
        guard let (image, name) = decode(call) else {
            call.resolve(["shared": false, "error": "invalid image"])
            return
        }
        let tmp = FileManager.default.temporaryDirectory.appendingPathComponent(name)
        guard let png = image.pngData(), (try? png.write(to: tmp, options: .atomic)) != nil else {
            call.resolve(["shared": false, "error": "write failed"])
            return
        }
        DispatchQueue.main.async { [weak self] in
            guard let host = self?.bridge?.viewController else {
                call.resolve(["shared": false, "error": "no view controller"])
                return
            }
            let sheet = UIActivityViewController(activityItems: [tmp], applicationActivities: nil)
            if let popover = sheet.popoverPresentationController {
                popover.sourceView = host.view
                popover.sourceRect = CGRect(x: host.view.bounds.midX, y: host.view.bounds.midY,
                                            width: 0, height: 0)
                popover.permittedArrowDirections = []
            }
            host.present(sheet, animated: true) { call.resolve(["shared": true]) }
        }
    }
}
