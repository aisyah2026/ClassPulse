package model;

import java.util.Locale;

/**
 * Short-answer question: free text marked by keyword matching against the
 * answer key / rubric. This is a PRELIMINARY assessment only — final
 * judgement of understanding is the teacher's (AI-assisted) review.
 */
public class ShortAnswerQuestion extends Question {
    public static final int MIN_WORDS_FOR_PARTIAL = 3;

    public ShortAnswerQuestion(String questionId, String sessionId, String text,
                               String answerKey, String rubric) {
        super(questionId, sessionId, text, answerKey, rubric);
        if ((answerKey == null || answerKey.isBlank()) && (rubric == null || rubric.isBlank())) {
            throw new IllegalArgumentException("A short-answer question needs an expected answer or a rubric.");
        }
    }

    @Override
    public String evaluateAnswer(String answerText) {
        if (answerText == null || answerText.isBlank()) return RESULT_INCORRECT;

        String[] keyWords = extractKeywords(answerKey);
        if (keyWords.length == 0) {
            // No key to match against — judge only by substance (word count).
            return countWords(answerText) >= MIN_WORDS_FOR_PARTIAL ? RESULT_PARTIAL : RESULT_INCORRECT;
        }

        String lower = answerText.toLowerCase(Locale.ROOT);
        int matches = 0;
        for (String keyword : keyWords) {
            if (lower.contains(keyword)) matches++;
        }
        double ratio = (double) matches / keyWords.length;
        if (ratio >= 0.6) return RESULT_CORRECT;
        if (ratio > 0 || countWords(answerText) >= MIN_WORDS_FOR_PARTIAL) return RESULT_PARTIAL;
        return RESULT_INCORRECT;
    }

    /** Extracts significant words (len >= 4, deduplicated) from the answer key. */
    private String[] extractKeywords(String key) {
        if (key == null || key.isBlank()) return new String[0];
        String[] words = key.toLowerCase(Locale.ROOT).split("[^a-zA-Z0-9]+");
        String[] temp = new String[words.length];
        int count = 0;
        for (String word : words) {
            if (word.length() < 4) continue;
            boolean duplicate = false;
            for (int i = 0; i < count; i++) {
                if (temp[i].equals(word)) { duplicate = true; break; }
            }
            if (!duplicate) temp[count++] = word;
        }
        String[] keywords = new String[count];
        for (int i = 0; i < count; i++) keywords[i] = temp[i];
        return keywords;
    }

    private int countWords(String text) {
        String[] words = text.trim().split("\\s+");
        return words.length;
    }

    @Override
    public String getType() { return "short"; }
}
