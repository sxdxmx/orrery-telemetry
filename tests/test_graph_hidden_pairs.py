"""A local list leaves chosen Mail lines out of the graph; the Mail itself stays."""
from __future__ import annotations

import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "dashboard"))
import graph_data  # noqa: E402


def test_a_listed_pair_loses_its_line_both_ways(tmp_path, monkeypatch):
    listed = tmp_path / "hidden.json"
    listed.write_text(json.dumps([["Ann", "Bob"], ["Odd"], "Cy", ["Dee", ""]]))
    monkeypatch.setenv("AGENTSTACK_GRAPH_HIDDEN_PAIRS", str(listed))
    pairs = graph_data.hidden_pairs()
    assert pairs == {frozenset({"Ann", "Bob"})}
    edges = [{"source": "Ann", "target": "Bob", "count": 1}, {"source": "Bob", "target": "Ann", "count": 2},
             {"source": "Ann", "target": "Cy", "count": 3}]
    assert graph_data.without_hidden_pairs(edges, pairs) == [{"source": "Ann", "target": "Cy", "count": 3}]


def test_without_a_list_every_line_stays(tmp_path, monkeypatch):
    monkeypatch.setenv("AGENTSTACK_GRAPH_HIDDEN_PAIRS", str(tmp_path / "absent.json"))
    edges = [{"source": "Ann", "target": "Bob"}]
    assert graph_data.hidden_pairs() == set()
    assert graph_data.without_hidden_pairs(edges, set()) is edges
    (tmp_path / "broken.json").write_text("{not json")
    monkeypatch.setenv("AGENTSTACK_GRAPH_HIDDEN_PAIRS", str(tmp_path / "broken.json"))
    assert graph_data.hidden_pairs() == set()
