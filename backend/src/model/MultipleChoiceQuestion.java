package model;

/**
 * Multiple-choice question: answers are option letters ("A".."D") and
 * evaluation against the correct option is definitive.
 */
public class MultipleChoiceQuestion extends Question {
    public static final int OPTION_COUNT = 4;

    private final String[] options = new String[OPTION_COUNT]; // fixed A-D options

    public MultipleChoiceQuestion(String questionId, String sessionId, String text,
                                  String[] options, String answerKey) {
        this(questionId, sessionId, text, options, answerKey, null);
    }

    /** Full constructor: rubric stores the teacher-only answer-key note. */
    public MultipleChoiceQuestion(String questionId, String sessionId, String text,
                                  String[] options, String answerKey, String rubric) {
        super(questionId, sessionId, text, answerKey, rubric);
        if (options == null || options.length != OPTION_COUNT) {
            throw new IllegalArgumentException("An MCQ requires exactly " + OPTION_COUNT + " options.");
        }
        for (String option : options) {
            if (option == null || option.isBlank()) {
                throw new IllegalArgumentException("MCQ options must not be empty.");
            }
        }
        for (int i = 0; i < OPTION_COUNT; i++) {
            this.options[i] = options[i];
        }
        // answerKey stores the correct option letter; validate it here.
        if (answerKey == null || !isValidOptionLetter(answerKey.trim().toUpperCase())) {
            throw new IllegalArgumentException("Answer key must be a valid option letter (A-D).");
        }
        this.answerKey = answerKey.trim().toUpperCase();
    }

    public static boolean isValidOptionLetter(String letter) {
        return letter != null && letter.length() == 1 && letter.charAt(0) >= 'A' && letter.charAt(0) < 'A' + OPTION_COUNT;
    }

    public String getOption(int index) { return options[index]; }

    public String[] getOptions() { return options; }

    @Override
    public String evaluateAnswer(String answerText) {
        if (answerText == null) return RESULT_INCORRECT;
        String letter = answerText.trim().toUpperCase();
        if (!isValidOptionLetter(letter)) return RESULT_INCORRECT;
        return letter.equals(answerKey) ? RESULT_CORRECT : RESULT_INCORRECT;
    }

    @Override
    public String getType() { return "mcq"; }
}
