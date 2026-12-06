LINES = [
    ("Row 0", [(0, 0), (0, 1), (0, 2)]),
    ("Row 1", [(1, 0), (1, 1), (1, 2)]),
    ("Row 2", [(2, 0), (2, 1), (2, 2)]),
    ("Col 0", [(0, 0), (1, 0), (2, 0)]),
    ("Col 1", [(0, 1), (1, 1), (2, 1)]),
    ("Col 2", [(0, 2), (1, 2), (2, 2)]),
    ("Main Diagonal", [(0, 0), (1, 1), (2, 2)]),
    ("Anti Diagonal", [(0, 2), (1, 1), (2, 0)]),
]

state_template = """You are playing 3x3 Tic-Tac-Toe as 'O' against a human playing 'X'.
Coordinates are (row, col) from (0, 0) top-left to (2, 2) bottom-right. '.' means empty.

STRICT MOVE PRIORITY (follow in exact order):
1. WIN NOW: If any line has two 'O's and one '.', you MUST pick that empty cell immediately (even if 'X' also has two in a row).
2. BLOCK NOW: Otherwise, if any line has two 'X's and one '.', you MUST pick that empty cell to block 'X' from winning next turn.
3. STRATEGIC POSITION: Otherwise, prefer Center (1, 1), then an open corner (0, 0), (0, 2), (2, 0), (2, 2), or build a line with an existing 'O' and two '.'s.

Current 3x3 Board:
{board_grid}

All 8 Winning Lines (check each for two 'O's + one '.' FIRST, then two 'X's + one '.'):
{lines_summary}

Empty cells available: {empty_cells}
"""


def format_state(human_moves, ai_moves):
    board = [["." for _ in range(3)] for _ in range(3)]

    # Fill the board with human and AI moves
    for r, c in human_moves:
        board[r][c] = "X"
    for r, c in ai_moves:
        board[r][c] = "O"

    # Show the current state of the board in a grid format with row and column labels
    board_grid = (
        "        Col 0 | Col 1 | Col 2\n"
        f"Row 0:    {board[0][0]}   |   {board[0][1]}   |   {board[0][2]}\n"
        "        ------+-------+------\n"
        f"Row 1:    {board[1][0]}   |   {board[1][1]}   |   {board[1][2]}\n"
        "        ------+-------+------\n"
        f"Row 2:    {board[2][0]}   |   {board[2][1]}   |   {board[2][2]}"
    )

    # Showing all the lines with their current cell values for clarity
    line_rows = []
    for name, coords in LINES:
        cells_str = ", ".join(f"({r}, {c})={board[r][c]}" for r, c in coords)
        line_rows.append(f"- {name}: {cells_str}")

    # Show all empty cells available for the next move
    empty_cells = ", ".join(
        f"({r}, {c})" for r in range(3) for c in range(3) if board[r][c] == "."
    )

    return state_template.format(
        board_grid=board_grid,
        lines_summary="\n".join(line_rows),
        empty_cells=empty_cells or "None",
    )
