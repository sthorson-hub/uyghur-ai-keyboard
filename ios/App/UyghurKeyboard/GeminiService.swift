import Foundation

class GeminiService {
    static let shared = GeminiService()
    private init() {}

    private var apiKey: String {
        if let key = Bundle.main.object(forInfoDictionaryKey: "GeminiAPIKey") as? String, !key.isEmpty {
            return key
        }
        return "AIzaSyCYCzvA1A_yWQz7MoSdDgC0RyB3CPra6j8"
    }

    private let endpoint = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent"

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

    // MARK: - Network fetch
    private func fetchFromNetwork(input: String, completion: @escaping (Result<[String], Error>) -> Void) {
        guard let url = URL(string: "\(endpoint)?key=\(apiKey)") else {
            completion(.success([]))
            return
        }

        let prompt = """
        You are an AI assistant for the Uyghur language. The user has started typing in Uyghur Arabic script.
        Their partial input is: "\(input)"

        Predict 3 natural sentence completions or continuations in Uyghur Arabic script.
        Rules:
        - Each suggestion must be a complete or meaningful sentence/phrase
        - Include the user's typed text at the start of each suggestion
        - Keep suggestions natural and conversational
        - Arabic script only (right-to-left Uyghur)
        - Return ONLY a JSON object like: {"suggestions": ["...", "...", "..."]}
        """

        let body: [String: Any] = [
            "contents": [["parts": [["text": prompt]]]],
            "generationConfig": [
                "temperature": 0.8,
                "maxOutputTokens": 300,
                "responseMimeType": "application/json"
            ]
        ]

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
                  let candidates = json["candidates"] as? [[String: Any]],
                  let content = candidates.first?["content"] as? [String: Any],
                  let parts = content["parts"] as? [[String: Any]],
                  let text = parts.first?["text"] as? String else {
                completion(.success([]))
                return
            }
            let cleaned = text.trimmingCharacters(in: .whitespacesAndNewlines)
            if let responseData = cleaned.data(using: .utf8),
               let parsed = try? JSONSerialization.jsonObject(with: responseData) as? [String: Any],
               let suggestions = parsed["suggestions"] as? [String] {
                completion(.success(suggestions))
            } else {
                completion(.success([]))
            }
        }.resume()
    }
}
