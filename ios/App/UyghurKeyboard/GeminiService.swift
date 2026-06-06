import Foundation

class GeminiService {
    static let shared = GeminiService()
    private init() {}

    // Backend proxy URL — API key lives on the server, never in the app
    // Update this to your deployed Vercel URL once deployed
    private let proxyEndpoint = "https://backend-sthorson.vercel.app/api/suggest"

    // MARK: - Offline fallback dictionary
    // Keyed by common Uyghur prefixes — shown instantly when network is unavailable
    private let fallbacks: [String: [String]] = [
        "ئە": [
            "ئەسسالامۇ ئەلەيكۇم، قانداق يۈرۈسىز؟",
            "ئەھۋالىڭىز قانداق؟",
            "ئەتە كۆرۈشەمدۇق."
        ],
        "سا": [
            "سائەت قانچە بولدى؟",
            "سالاملاشقىلى كەلدىم.",
            "سابىر بولۇڭ، كېلىۋاتىمەن."
        ],
        "بۈ": [
            "بۈگۈن ھاۋا بەك ياخشى.",
            "بۈگۈن كۆرىشەمدۇق؟",
            "بۈگۈن بەك ئالدىراش بولدۇم."
        ],
        "مەن": [
            "مەن ئازراق كېچىكىپ قالىمەن.",
            "مەن ھازىر يولدا بارىمەن.",
            "مەن سىزگە ئۇقتۇرماقچى بولغاندىم."
        ],
        "رەھ": [
            "رەھمەت سىزگە، بەك ياردەم بولدى.",
            "رەھمەت كۆپ تەشەككۈر.",
            "رەھمەت، ئۆزىڭىزمۇ ساقلىق بولۇڭ."
        ],
        "ياخ": [
            "ياخشىمۇسىز؟",
            "ياخشى، راھەت بولۇڭ.",
            "ياخشى قالىڭ، خەير."
        ],
        "خەي": [
            "خەير، كۆرۈشكىچە.",
            "خەير، ساقلىق بولۇڭ.",
            "خەير، يامان بولمىسۇن."
        ],
        "كۆر": [
            "كۆرۈشكىچە خەير.",
            "كۆرۈشكەندە ئېيتىمىز.",
            "كۆرۈشۈپ تۇرايلى."
        ],
        "قان": [
            "قانداق يۈرۈسىز؟",
            "قانداق بولدى ئىشلار؟",
            "قاندىقتۇر ئەھۋالىڭىز؟"
        ],
        "ئۇ": [
            "ئۇ يەردە كۈتۈپ تۇرۇڭ.",
            "ئۇيغۇرچە يازغاندا ياردەم بەرىمەن.",
            "ئۇنداقتا كۆرۈشۈپ تۇرايلى."
        ],
        "بار": [
            "بارىدىغان ئورۇنغا يەتتىمىز.",
            "بارلىق ئىشلار ياخشى.",
            "باردىم، ھازىر قايتىمەن."
        ],
        "كەل": [
            "كەلگىنىڭىزگە خۇشال بولدۇم.",
            "كەلسىڭىز بەك ياخشى بولاتتى.",
            "كېلىۋاتىمەن، بىر ئاز كۈتۈڭ."
        ],
        "ھازى": [
            "ھازىر يولدا بارىمەن.",
            "ھازىر بوش ئەمەسمەن.",
            "ھازىر دەرس ئوقۇۋاتىمەن."
        ],
        "تاما": [
            "تاماق يېدىڭىزمۇ؟",
            "تاماقنى بىرلىكتە يەيلى.",
            "تاماق تەييار بولدى، كېلىڭ."
        ],
        "ئاي": [
            "ئايلىق مائاش كەلدىمۇ؟",
            "ئايدىن كۈن چىقتى.",
            "ئاي، بەك ئۇزاق بولدى."
        ],
    ]

    // MARK: - Public API
    func getSuggestions(for input: String, completion: @escaping (Result<[String], Error>) -> Void) {
        // Try network first, fall back to offline if it fails or times out
        fetchFromNetwork(input: input) { result in
            switch result {
            case .success(let suggestions) where !suggestions.isEmpty:
                completion(.success(suggestions))
            default:
                // Network failed or returned empty — use offline fallbacks
                completion(.success(self.offlineSuggestions(for: input)))
            }
        }
    }

    // MARK: - Offline matching
    private func offlineSuggestions(for input: String) -> [String] {
        let trimmed = input.trimmingCharacters(in: .whitespaces)
        guard trimmed.count >= 2 else { return [] }

        // Try longest prefix match first
        for length in stride(from: min(trimmed.count, 4), through: 2, by: -1) {
            let prefix = String(trimmed.prefix(length))
            if let matches = fallbacks[prefix] {
                // Filter to those that start with what the user typed, or return all
                let filtered = matches.filter { $0.hasPrefix(trimmed) }
                return filtered.isEmpty ? matches : filtered
            }
        }

        // Generic fallbacks if nothing matched
        return [
            "\(trimmed) — ياخشى.",
            "\(trimmed) — رەھمەت.",
            "\(trimmed) — كۆرۈشكىچە."
        ]
    }

    // MARK: - Network fetch (via backend proxy)
    private func fetchFromNetwork(input: String, completion: @escaping (Result<[String], Error>) -> Void) {
        guard let url = URL(string: proxyEndpoint) else {
            completion(.success([]))
            return
        }

        let body: [String: Any] = ["input": input]
        guard let data = try? JSONSerialization.data(withJSONObject: body) else {
            completion(.success([]))
            return
        }

        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = data
        request.timeoutInterval = 5 // Fail fast so offline kicks in quickly

        URLSession.shared.dataTask(with: request) { data, _, error in
            if let error = error {
                completion(.failure(error))
                return
            }
            guard let data = data,
                  let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                  let suggestions = json["suggestions"] as? [String] else {
                completion(.success([]))
                return
            }
            completion(.success(suggestions))
        }.resume()
    }
}
