import UIKit

protocol UyghurKeyboardViewDelegate: AnyObject {
    func didTapKey(_ character: String)
    func didTapBackspace()
    func didTapSpace()
    func didTapReturn()
    func didTapNextKeyboard()
}

class UyghurKeyboardView: UIView {

    weak var delegate: UyghurKeyboardViewDelegate?

    // Uyghur Arabic script rows (right-to-left display, standard Uyghur layout)
    private let rows: [[String]] = [
        ["ق","ۋ","ە","ر","ت","ي","ئۇ","ئى","ئو","پ"],
        ["ا","س","د","ف","گ","ھ","ج","ك","ل"],
        ["⬅︎","ز","شر","ç","ۋ","ب","ن","م","⌫"],
        ["🌐","،","SPACE",".",  "↩"]
    ]

    // Actual characters sent for special display labels
    private let charMap: [String: String] = [
        "⬅︎": "shift", // placeholder, not used
        "⌫": "backspace",
        "🌐": "globe",
        "SPACE": "space",
        "↩": "return",
        "شر": "ش",
        "ç": "چ",
    ]

    private let keyBg = UIColor.white
    private let specialBg = UIColor(red: 0.68, green: 0.70, blue: 0.75, alpha: 1.0)
    private let keyCorner: CGFloat = 5

    override init(frame: CGRect) {
        super.init(frame: frame)
        build()
    }
    required init?(coder: NSCoder) { fatalError() }

    private func build() {
        let outerStack = UIStackView()
        outerStack.translatesAutoresizingMaskIntoConstraints = false
        outerStack.axis = .vertical
        outerStack.spacing = 8
        outerStack.distribution = .fillEqually
        addSubview(outerStack)

        NSLayoutConstraint.activate([
            outerStack.topAnchor.constraint(equalTo: topAnchor, constant: 8),
            outerStack.bottomAnchor.constraint(equalTo: bottomAnchor, constant: -8),
            outerStack.leadingAnchor.constraint(equalTo: leadingAnchor, constant: 4),
            outerStack.trailingAnchor.constraint(equalTo: trailingAnchor, constant: -4),
        ])

        for (rowIndex, row) in rows.enumerated() {
            let rowStack = UIStackView()
            rowStack.axis = .horizontal
            rowStack.spacing = 6
            rowStack.distribution = rowIndex == 3 ? .fill : .fillEqually

            for label in row {
                let btn = makeKey(label: label, rowIndex: rowIndex)
                if rowIndex == 3 {
                    if label == "SPACE" {
                        btn.setContentHuggingPriority(.defaultLow, for: .horizontal)
                    } else {
                        btn.setContentHuggingPriority(.defaultHigh, for: .horizontal)
                        btn.widthAnchor.constraint(equalToConstant: label == "🌐" ? 42 : 44).isActive = true
                    }
                }
                rowStack.addArrangedSubview(btn)
            }
            outerStack.addArrangedSubview(rowStack)
        }
    }

    private func makeKey(label: String, rowIndex: Int) -> UIButton {
        let isSpecial = ["⌫","🌐","↩","SPACE","⬅︎"].contains(label)
        let btn = UIButton(type: .system)
        btn.backgroundColor = isSpecial ? specialBg : keyBg
        btn.layer.cornerRadius = keyCorner
        btn.layer.shadowColor = UIColor.black.cgColor
        btn.layer.shadowOffset = CGSize(width: 0, height: 1)
        btn.layer.shadowRadius = 0
        btn.layer.shadowOpacity = 0.35
        btn.clipsToBounds = false

        let displayLabel = charMap[label] ?? label
        if label == "⌫" {
            btn.setImage(UIImage(systemName: "delete.left"), for: .normal)
            btn.tintColor = .darkGray
        } else if label == "🌐" {
            btn.setImage(UIImage(systemName: "globe"), for: .normal)
            btn.tintColor = .darkGray
        } else if label == "SPACE" {
            btn.setTitle("space", for: .normal)
            btn.setTitleColor(.darkGray, for: .normal)
            btn.titleLabel?.font = UIFont.systemFont(ofSize: 15, weight: .regular)
        } else if label == "↩" {
            btn.setImage(UIImage(systemName: "return"), for: .normal)
            btn.tintColor = .darkGray
        } else {
            btn.setTitle(displayLabel, for: .normal)
            btn.setTitleColor(.black, for: .normal)
            btn.titleLabel?.font = UIFont.systemFont(ofSize: 20, weight: .regular)
        }

        btn.accessibilityIdentifier = label
        btn.addTarget(self, action: #selector(keyTapped(_:)), for: .touchUpInside)
        return btn
    }

    @objc private func keyTapped(_ sender: UIButton) {
        let id = sender.accessibilityIdentifier ?? ""
        switch id {
        case "⌫": delegate?.didTapBackspace()
        case "🌐": delegate?.didTapNextKeyboard()
        case "SPACE": delegate?.didTapSpace()
        case "↩": delegate?.didTapReturn()
        default:
            let char = charMap[id] ?? id
            delegate?.didTapKey(char)
        }
    }
}
