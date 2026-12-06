"""WCAG contrast check for the dark-first OLED theme (both themes).

Asserts every text/background pair used by the portal meets 4.5:1.
Run: python scripts/check_contrast.py
"""


def luminance(hexcode):
    hexcode = hexcode.lstrip("#")
    rgb = [int(hexcode[i:i + 2], 16) / 255 for i in (0, 2, 4)]

    def channel(c):
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4

    r, g, b = (channel(c) for c in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def ratio(fg, bg):
    a, b = luminance(fg), luminance(bg)
    return (max(a, b) + 0.05) / (min(a, b) + 0.05)


DARK = {
    "fg/bg": ("#F8FAFC", "#020617"),
    "muted-fg/bg": ("#94A3B8", "#020617"),
    "muted-fg/card": ("#94A3B8", "#0E1223"),
    "muted-fg/muted": ("#94A3B8", "#1A1E2F"),
    "primary-link/bg": ("#7DD3FC", "#020617"),
    "primary-link/card": ("#7DD3FC", "#0E1223"),
    "on-primary/primary": ("#04121F", "#7DD3FC"),
    "accent-text/card": ("#22C55E", "#0E1223"),
    "accent-text/muted": ("#22C55E", "#1A1E2F"),
    "on-accent/accent": ("#052012", "#22C55E"),
    "destructive/card": ("#EF4444", "#0E1223"),
    "header-text/header": ("#FFFFFF", "#060B18"),
    "nav-pill": ("#060B18", "#FFFFFF"),
    "code-fg/code-bg": ("#E8EEF4", "#060B18"),
    "pill-fg/pill-bg": ("#052012", "#22C55E"),
    "step-fg/step-bg": ("#04121F", "#7DD3FC"),
}

LIGHT = {
    "fg/bg": ("#1E3A8A", "#F8FAFC"),
    "muted-fg/bg": ("#475569", "#F8FAFC"),
    "muted-fg/card": ("#475569", "#FFFFFF"),
    "muted-fg/muted": ("#475569", "#E9EEF6"),
    "primary-link/bg": ("#1E40AF", "#F8FAFC"),
    "primary-link/card": ("#1E40AF", "#FFFFFF"),
    "on-primary/primary": ("#FFFFFF", "#1E40AF"),
    "accent-text/card": ("#8A5A00", "#FFFFFF"),
    "accent-text/muted": ("#8A5A00", "#E9EEF6"),
    "on-accent/accent": ("#1A1206", "#D97706"),
    "destructive/card": ("#DC2626", "#FFFFFF"),
    "header-text/header": ("#FFFFFF", "#1E3A8A"),
    "nav-pill": ("#1E3A8A", "#FFFFFF"),
    "code-fg/code-bg": ("#E8EEF4", "#0F1C2B"),
    "pill-fg/pill-bg": ("#FFFFFF", "#1E3A8A"),
    "step-fg/step-bg": ("#FFFFFF", "#1E40AF"),
}


def main():
    failed = []
    for theme, pairs in (("dark", DARK), ("light", LIGHT)):
        for name, (fg, bg) in pairs.items():
            r = ratio(fg, bg)
            flag = "OK " if r >= 4.5 else "FAIL"
            print(f"{flag} {theme:5} {name:20} {r:5.2f}:1")
            if r < 4.5:
                failed.append((theme, name, r))
    if failed:
        raise SystemExit(f"{len(failed)} pairs below 4.5:1")
    print("all pairs pass 4.5:1")


if __name__ == "__main__":
    main()
