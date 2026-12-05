import pytest
from backend.similarity.ast_normalizer import (
    extract_function_fingerprints_from_source,
    compute_structural_similarity,
    is_trivial_function,
)
from backend.similarity.baseline_text import compute_text_similarity

def test_ast_normalization_variable_renaming():
    code_original = """
def calculate_metrics(items, threshold):
    \"\"\"Docstring explaining metrics calculation.\"\"\"
    total = 0
    count = 0
    for item in items:
        if item > threshold:
            total += item
            count += 1
    if count == 0:
        return 0
    return total / count
"""

    code_renamed = """
def compute_scores(data_list, min_val):
    # Notice different docstring / comments and renamed identifiers
    sum_val = 0
    num_matches = 0
    for val in data_list:
        if val > min_val:
            sum_val += val
            num_matches += 1
    if num_matches == 0:
        return 0
    return sum_val / num_matches
"""

    fps1 = extract_function_fingerprints_from_source(code_original, "original.py")
    fps2 = extract_function_fingerprints_from_source(code_renamed, "renamed.py")

    assert len(fps1) == 1
    assert len(fps2) == 1

    # Exact structural twin test
    assert fps1[0].structural_hash == fps2[0].structural_hash
    score = compute_structural_similarity(fps1[0], fps2[0])
    assert score == 1.0

    # Whereas text diff should show significant discrepancy due to renamed variables
    text_score = compute_text_similarity(code_original, code_renamed)
    assert text_score < 0.65, f"Text score was {text_score}, expected < 0.65"

def test_trivial_boilerplate_exclusion():
    boilerplate_code = """
class DataModel:
    def __init__(self, val):
        self.val = val

    def get_val(self):
        return self.val

    def set_val(self, val):
        self.val = val

    def empty_hook(self):
        pass

    def real_business_logic(self, matrix, multiplier):
        output = []
        for row in matrix:
            new_row = [elem * multiplier for elem in row if elem > 0]
            output.append(new_row)
        return output
"""
    fps = extract_function_fingerprints_from_source(boilerplate_code, "model.py")
    # Only real_business_logic should be extracted; __init__, get_val, set_val, empty_hook should be ignored
    names = [f.function_name for f in fps]
    assert "real_business_logic" in names
    assert "__init__" not in names
    assert "get_val" not in names
    assert "set_val" not in names
    assert "empty_hook" not in names

def test_structural_similarity_dissimilar_functions():
    func1 = """
def binary_search(arr, target):
    low = 0
    high = len(arr) - 1
    while low <= high:
        mid = (low + high) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1
"""
    func2 = """
def read_and_parse_json(file_path):
    import json
    with open(file_path, 'r') as f:
        data = json.load(f)
    result = {}
    for k, v in data.items():
        result[str(k).upper()] = str(v)
    return result
"""
    fps1 = extract_function_fingerprints_from_source(func1, "search.py")
    fps2 = extract_function_fingerprints_from_source(func2, "parser.py")

    assert len(fps1) == 1
    assert len(fps2) == 1

    sim = compute_structural_similarity(fps1[0], fps2[0])
    assert sim < 0.35, f"Similarity between unrelated functions was {sim}, expected < 0.35"

def test_pairwise_matrix_and_csv_export():
    import io
    import csv
    from unittest.mock import MagicMock
    from backend.similarity.router import get_pairwise_similarity_matrix, export_pairwise_similarity_csv
    from backend.db.models import Analysis, SimilarityMatch

    mock_user = MagicMock()
    mock_user.id = 1

    mock_a1 = MagicMock()
    mock_a1.id = 10
    mock_a1.source = "https://github.com/ex/repo1.git"
    mock_a1.mode = "full"
    mock_a1.created_at = None

    mock_a2 = MagicMock()
    mock_a2.id = 20
    mock_a2.source = "https://github.com/ex/repo2.git"
    mock_a2.mode = "full"
    mock_a2.created_at = None

    mock_m = MagicMock()
    mock_m.analysis_id = 10
    mock_m.target_ref = mock_a2.source
    mock_m.score = 0.85

    mock_db = MagicMock()
    mock_query_a = MagicMock()
    mock_query_a.filter.return_value.order_by.return_value.limit.return_value.all.return_value = [mock_a1, mock_a2]
    mock_query_m = MagicMock()
    mock_query_m.filter.return_value.all.return_value = [mock_m]

    def mock_query(model):
        if model == Analysis:
            return mock_query_a
        return mock_query_m

    mock_db.query.side_effect = mock_query

    res = get_pairwise_similarity_matrix(None, mock_user, mock_db)
    assert len(res.labels) == 2
    assert res.matrix[0][0] == 1.0
    assert res.matrix[1][1] == 1.0
    assert res.matrix[0][1] == 0.85
    assert res.matrix[1][0] == 0.85

    # Test CSV export
    csv_resp = export_pairwise_similarity_csv(mock_user, mock_db)
    assert csv_resp.media_type == "text/csv"
    assert b"85.0%" in csv_resp.body

def test_pairwise_matrix_matches_formatted_peer_label():
    from unittest.mock import MagicMock
    from backend.similarity.router import get_pairwise_similarity_matrix
    from backend.db.models import Analysis

    mock_user = MagicMock(id=1)
    a1 = MagicMock(id=2, source="https://github.com/ex/r1.git", mode="full", created_at=None)
    a2 = MagicMock(id=20, source="https://github.com/ex/r2.git", mode="full", created_at=None)
    a3 = MagicMock(id=30, source="https://github.com/ex/r3.git", mode="full", created_at=None)

    # Engine stores target_ref as "Analysis #<id> (<source>)"
    m = MagicMock(analysis_id=30, target_ref="Analysis #20 (https://github.com/ex/r2.git)", score=0.92)

    mock_db = MagicMock()
    mock_query_a = MagicMock()
    mock_query_a.filter.return_value.order_by.return_value.limit.return_value.all.return_value = [a1, a2, a3]
    mock_query_m = MagicMock()
    mock_query_m.filter.return_value.all.return_value = [m]
    mock_db.query.side_effect = lambda model: mock_query_a if model == Analysis else mock_query_m

    res = get_pairwise_similarity_matrix(None, mock_user, mock_db)
    # a2 (idx 1) and a3 (idx 2) must match 0.92; a1 (#2, idx 0) must NOT prefix-match #20
    assert res.matrix[1][2] == 0.92
    assert res.matrix[2][1] == 0.92
    assert res.matrix[0][2] == 0.0

def test_ast_normalization_varargs_kwargs_and_except():
    src_a = """
def run_job(first, /, *items, scale=1, **extra):
    results = []
    for item in items:
        try:
            results.append(int(item) * scale + first)
        except ValueError as err:
            results.append(len(str(err)))
    return results, extra
"""
    src_b = """
def exec_task(base, /, *vals, factor=1, **opts):
    out = []
    for val in vals:
        try:
            out.append(int(val) * factor + base)
        except ValueError as exc:
            out.append(len(str(exc)))
    return out, opts
"""
    fps_a = extract_function_fingerprints_from_source(src_a, "a.py")
    fps_b = extract_function_fingerprints_from_source(src_b, "b.py")
    assert len(fps_a) == 1 and len(fps_b) == 1
    assert fps_a[0].structural_hash == fps_b[0].structural_hash
    assert compute_structural_similarity(fps_a[0], fps_b[0]) == 1.0
