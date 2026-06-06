import UIKit

class SuggestionBarView: UIView {

    var onSuggestionTap: ((String) -> Void)?
    private var buttons: [UIButton] = []
    private var spinner: UIActivityIndicatorView!
    private var dividers: [UIView] = []
    private var activeStackView: UIStackView?

    override init(frame: CGRect) {
        super.init(frame: frame)
        backgroundColor = UIColor(red: 0.82, green: 0.84, blue: 0.88, alpha: 1.0)
        let border = UIView()
        border.backgroundColor = UIColor.black.withAlphaComponent(0.15)
        border.translatesAutoresizingMaskIntoConstraints = false
        addSubview(border)
        NSLayoutConstraint.activate([
            border.bottomAnchor.constraint(equalTo: bottomAnchor),
            border.leadingAnchor.constraint(equalTo: leadingAnchor),
            border.trailingAnchor.constraint(equalTo: trailingAnchor),
            border.heightAnchor.constraint(equalToConstant: 0.5),
        ])
        spinner = UIActivityIndicatorView(style: .medium)
        spinner.translatesAutoresizingMaskIntoConstraints = false
        spinner.hidesWhenStopped = true
        spinner.color = .systemGray
        addSubview(spinner)
        NSLayoutConstraint.activate([
            spinner.centerXAnchor.constraint(equalTo: centerXAnchor),
            spinner.centerYAnchor.constraint(equalTo: centerYAnchor),
        ])
    }

    required init?(coder: NSCoder) { fatalError() }

    func update(suggestions: [String], loading: Bool) {
        buttons.forEach { $0.removeFromSuperview() }
        dividers.forEach { $0.removeFromSuperview() }
        activeStackView?.removeFromSuperview()
        buttons = []
        dividers = []
        activeStackView = nil

        if loading {
            spinner.startAnimating()
            return
        }
        spinner.stopAnimating()
        guard !suggestions.isEmpty else { return }

        let stackView = UIStackView()
        stackView.translatesAutoresizingMaskIntoConstraints = false
        stackView.axis = .horizontal
        stackView.distribution = .fillEqually
        stackView.alignment = .fill
        addSubview(stackView)
        activeStackView = stackView
        NSLayoutConstraint.activate([
            stackView.topAnchor.constraint(equalTo: topAnchor),
            stackView.bottomAnchor.constraint(equalTo: bottomAnchor, constant: -0.5),
            stackView.leadingAnchor.constraint(equalTo: leadingAnchor),
            stackView.trailingAnchor.constraint(equalTo: trailingAnchor),
        ])

        for (i, text) in suggestions.prefix(3).enumerated() {
            if i > 0 {
                let div = UIView()
                div.backgroundColor = UIColor.black.withAlphaComponent(0.15)
                div.translatesAutoresizingMaskIntoConstraints = false
                div.widthAnchor.constraint(equalToConstant: 0.5).isActive = true
                stackView.addArrangedSubview(div)
                dividers.append(div)
            }
            let btn = UIButton(type: .system)
            btn.setTitle(text, for: .normal)
            btn.titleLabel?.font = UIFont.systemFont(ofSize: 15, weight: .regular)
            btn.setTitleColor(UIColor(red: 0.08, green: 0.08, blue: 0.1, alpha: 1), for: .normal)
            btn.titleLabel?.lineBreakMode = .byTruncatingTail
            btn.semanticContentAttribute = .forceRightToLeft
            btn.contentEdgeInsets = UIEdgeInsets(top: 0, left: 8, bottom: 0, right: 8)
            btn.addTarget(self, action: #selector(suggestionTapped(_:)), for: .touchUpInside)
            btn.tag = i
            stackView.addArrangedSubview(btn)
            // Store reference for tap lookup
            objc_setAssociatedObject(btn, &AssocKey.suggestionText, text, .OBJC_ASSOCIATION_RETAIN_NONATOMIC)
        }
    }

    @objc private func suggestionTapped(_ sender: UIButton) {
        if let text = objc_getAssociatedObject(sender, &AssocKey.suggestionText) as? String {
            onSuggestionTap?(text)
        }
    }
}

private enum AssocKey {
    static var suggestionText = "suggestionText"
}
