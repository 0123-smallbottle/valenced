package smallbottle.compact;

import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
import android.text.style.RelativeSizeSpan;
import android.widget.TextView;
import app.valenced.plugins.PluginBuilder;
import de.robv.android.xposed.XC_MethodHook;
import de.robv.android.xposed.XposedBridge;
import java.lang.reflect.Method;
import java.util.ArrayList;
import kotlin.Unit;

public final class CompactMode {
    public static final PluginBuilder plugin = new PluginBuilder();
    private static final ArrayList<XC_MethodHook.Unhook> hooks = new ArrayList<>();

    static {
        plugin.start(scope -> {
            try {
                Class<?> view = scope.getClassLoader().loadClass(
                    "com.facebook.drawee.span.SimpleDraweeSpanTextView");
                for (Method method : view.getDeclaredMethods()) {
                    if (!method.getName().equals("setDraweeSpanStringBuilder")
                            || method.getParameterTypes().length == 0) continue;
                    hooks.add(XposedBridge.hookMethod(method, new XC_MethodHook() {
                        @Override protected void beforeHookedMethod(MethodHookParam param) {
                            if (param.args[0] instanceof SpannableStringBuilder
                                    && param.thisObject instanceof TextView) {
                                style((SpannableStringBuilder) param.args[0],
                                    ((TextView) param.thisObject).getCurrentTextColor());
                            }
                        }
                    }));
                }
            } catch (ClassNotFoundException e) {
                // On changed clients the invisible delimiters leave plain time readable.
                XposedBridge.log(e);
            }
            return Unit.INSTANCE;
        });
        plugin.stop(scope -> {
            for (XC_MethodHook.Unhook hook : hooks) hook.unhook();
            hooks.clear();
            return Unit.INSTANCE;
        });
    }

    static void style(SpannableStringBuilder text, int foreground) {
        int end = Timestamp.end(text);
        if (end < 0) return;
        int flags = text.charAt(1) - 0xfe00;
        text.delete(end, end + 1);
        text.delete(0, 2);
        int limit = end - 2;
        if ((flags & 1) != 0)
            text.setSpan(new RelativeSizeSpan(0.75f), 0, limit, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        if ((flags & 2) != 0)
            text.setSpan(new ForegroundColorSpan(Timestamp.gray(foreground)), 0, limit,
                Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
    }
}
