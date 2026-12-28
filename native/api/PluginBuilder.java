// Compile-only signatures from Valenced's Android plugin API. Never shipped.
package app.valenced.plugins;
import kotlin.Unit;
import kotlin.jvm.functions.Function1;
public final class PluginBuilder {
    public native void start(Function1<PluginScope, Unit> fn);
    public native void stop(Function1<PluginScope, Unit> fn);
}
