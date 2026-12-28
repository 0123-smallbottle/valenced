package smallbottle.compact;

public final class TimestampTest {
    public static void main(String[] args) {
        for (int flags = 1; flags <= 3; flags++) {
            String time = "1:04 PM";
            String input = "\u2063" + (char)(0xfe00 + flags) + time + "\u2063  Lee  Hello";
            int end = Timestamp.end(input);
            assert input.substring(2, end).equals(time);
            assert input.substring(end + 1).equals("  Lee  Hello");
        }
        assert Timestamp.end("regular message") == -1;
        assert Timestamp.end("\u2063\ufe03missing end") == -1;
        assert Timestamp.end("\u2063\ufe03\u2063") == -1;
        assert Timestamp.gray(0xffffffff) == 0xffa1a1aa;
        assert Timestamp.gray(0xff000000) == 0xff62626d;
    }
}
