import unittest
from unittest.mock import patch

from ufo_pipeline import analyze, llm
from ufo_pipeline.config import Endpoint


class TruncationRecoveryTests(unittest.TestCase):
    def test_chain_retains_truncation_when_fallback_returns_invalid_json(self):
        chain = llm.Chain([Endpoint("primary", "http://primary", "", "model"),
                           Endpoint("backup", "http://backup", "", "model")])

        def respond(endpoint, *args, **kwargs):
            if endpoint.name == "primary":
                raise llm.TruncatedError("response truncated")
            return "not JSON", {}

        with patch.object(llm, "chat", side_effect=respond):
            with self.assertRaises(llm.AllEndpointsFailed) as caught:
                chain.json([], max_tokens=10, max_tokens_ceiling=20)
        self.assertTrue(caught.exception.had_truncation)

    def test_analysis_splits_after_mixed_endpoint_failure(self):
        class Chain:
            def json(self, messages, **kwargs):
                text = messages[-1]["content"]
                if "[[PAGE 1]]" in text and "[[PAGE 2]]" in text:
                    raise llm.AllEndpointsFailed("mixed failures", had_truncation=True)
                return {"segment_summary": "Analyzed"}, "test"

        result = analyze._extract_units([{"n": 1, "text": "First"}, {"n": 2, "text": "Second"}],
                                        {"media_type": "pdf"}, Chain(), 1, 1, "")
        self.assertEqual(result["_units"], [1, 2])
        self.assertEqual(result["segment_summary"], "Analyzed Analyzed")

    def test_analysis_does_not_split_unrelated_failures(self):
        class Chain:
            def json(self, messages, **kwargs):
                raise llm.AllEndpointsFailed("connection failed")

        with self.assertRaises(llm.AllEndpointsFailed):
            analyze._extract_units([{"n": 1, "text": "First"}, {"n": 2, "text": "Second"}],
                                   {"media_type": "pdf"}, Chain(), 1, 1, "")

    def test_analysis_splits_dense_short_table_page(self):
        class Chain:
            def json(self, messages, **kwargs):
                text = messages[-1]["content"]
                if "row-one" in text and "row-four" in text:
                    raise llm.TruncatedError("response truncated")
                return {"segment_summary": "Analyzed"}, "test"

        page = "\n".join(row + "x" * 120 for row in ("row-one", "row-two", "row-three", "row-four"))
        result = analyze._extract_units([{"n": 3, "text": page}], {"media_type": "pdf"}, Chain(), 1, 1, "")
        self.assertEqual(result["_units"], [3])
        self.assertEqual(result["segment_summary"], "Analyzed Analyzed")


if __name__ == "__main__":
    unittest.main()
