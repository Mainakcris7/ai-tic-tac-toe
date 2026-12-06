from langchain_core.decisions import Choice
from langchain_google_genai import GoogleGenAIClassifier
from tic_tac_toe.utils.formatter import format_state

classifier = GoogleGenAIClassifier(model="gemini-decision-1")

ALL_CELLS = {
    "(0, 0)": "Row 0, Col 0 — Top-left corner",
    "(0, 1)": "Row 0, Col 1 — Top-middle edge",
    "(0, 2)": "Row 0, Col 2 — Top-right corner",
    "(1, 0)": "Row 1, Col 0 — Middle-left edge",
    "(1, 1)": "Row 1, Col 1 — Center",
    "(1, 2)": "Row 1, Col 2 — Middle-right edge",
    "(2, 0)": "Row 2, Col 0 — Bottom-left corner",
    "(2, 1)": "Row 2, Col 1 — Bottom-middle edge",
    "(2, 2)": "Row 2, Col 2 — Bottom-right corner",
}


def get_next_move(human_moves, ai_moves):
    occupied = {(r, c) for r, c in human_moves} | {(r, c) for r, c in ai_moves}
    available_criteria = {
        key: desc
        for key, desc in ALL_CELLS.items()
        if (int(key[1]), int(key[-2])) not in occupied
    }

    if not available_criteria:
        raise ValueError("No empty cells left on the board.")

    state = format_state(human_moves, ai_moves)
    res = classifier.invoke(
        {
            "state": state,
            "questions": {
                "next_move": Choice(
                    instructions=(
                        "Select the single best empty cell for O. "
                        "Priority 1: Win immediately by completing three O's in a line. "
                        "Priority 2: Block X from winning on a line with two X's and one empty cell. "
                        "Priority 3: Take Center (1, 1) if open, otherwise take a strong corner or build a line."
                    ),
                    criteria=available_criteria,
                )
            },
        }
    )
    result = res.choices["next_move"].choice
    return {
        "next_move": [int(result[1]), int(result[-2])],
        "confidence": res.choices["next_move"].confidence,
    }
