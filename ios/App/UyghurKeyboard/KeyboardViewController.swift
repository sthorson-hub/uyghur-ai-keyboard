import UIKit

class KeyboardViewController: UIInputViewController {

    // MARK: - State
    private var typedText: String = ""
    private var suggestions: [String] = []
    private var debounceTimer: Timer?

    // MARK: - UI
    private var suggestionBar: SuggestionBarView!
    private var keyboardView: UyghurKeyboardView!

    // MARK: - Lifecycle
    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.82, green: 0.84, blue: 0.88, alpha: 1.0)
        setupSuggestionBar()
        setupKeyboardView()
        applyLayout()
    }

    override func viewWillLayoutSubviews() {
        super.viewWillLayoutSubviews()
    }

    // MARK: - Setup
    private func setupSuggestionBar() {
        suggestionBar = SuggestionBarView()
        suggestionBar.translatesAutoresizingMaskIntoConstraints = false
        suggestionBar.onSuggestionTap = { [weak self] text in
            self?.applySuggestion(text)
        }
        view.addSubview(suggestionBar)
    }

    private func setupKeyboardView() {
        keyboardView = UyghurKeyboardView()
        keyboardView.translatesAutoresizingMaskIntoConstraints = false
        keyboardView.delegate = self
        view.addSubview(keyboardView)
    }

    private func applyLayout() {
        NSLayoutConstraint.activate([
            suggestionBar.topAnchor.constraint(equalTo: view.topAnchor),
            suggestionBar.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            suggestionBar.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            suggestionBar.heightAnchor.constraint(equalToConstant: 48),

            keyboardView.topAnchor.constraint(equalTo: suggestionBar.bottomAnchor),
            keyboardView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            keyboardView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            keyboardView.bottomAnchor.constraint(equalTo: view.bottomAnchor),
        ])
    }

    // MARK: - Text handling
    private func insertText(_ text: String) {
        textDocumentProxy.insertText(text)
        if text == " " || text == "\n" {
            typedText = ""
        } else {
            typedText += text
        }
        scheduleSuggestion()
    }

    private func deleteBackward() {
        textDocumentProxy.deleteBackward()
        if !typedText.isEmpty { typedText = String(typedText.dropLast()) }
        scheduleSuggestion()
    }

    private func applySuggestion(_ suggestion: String) {
        for _ in typedText { textDocumentProxy.deleteBackward() }
        textDocumentProxy.insertText(suggestion + " ")
        typedText = ""
        suggestionBar.update(suggestions: [], loading: false)
    }

    // MARK: - AI Suggestions
    private func scheduleSuggestion() {
        debounceTimer?.invalidate()
        let trimmed = typedText.trimmingCharacters(in: .whitespaces)
        guard trimmed.count >= 2 else {
            suggestionBar.update(suggestions: [], loading: false)
            return
        }
        suggestionBar.update(suggestions: [], loading: true)
        debounceTimer = Timer.scheduledTimer(withTimeInterval: 0.9, repeats: false) { [weak self] _ in
            self?.fetchSuggestions()
        }
    }

    private func fetchSuggestions() {
        let input = typedText.trimmingCharacters(in: .whitespaces)
        guard !input.isEmpty else { return }
        GeminiService.shared.getSuggestions(for: input) { [weak self] result in
            DispatchQueue.main.async {
                switch result {
                case .success(let texts): self?.suggestionBar.update(suggestions: texts, loading: false)
                case .failure: self?.suggestionBar.update(suggestions: [], loading: false)
                }
            }
        }
    }
}

// MARK: - Keyboard Delegate
extension KeyboardViewController: UyghurKeyboardViewDelegate {
    func didTapKey(_ character: String) { insertText(character) }
    func didTapBackspace() { deleteBackward() }
    func didTapSpace() { insertText(" ") }
    func didTapReturn() { textDocumentProxy.insertText("\n"); typedText = "" }
    func didTapNextKeyboard() { advanceToNextInputMode() }
}
