package com.yueyue.ifphone;

import android.app.Activity;
import android.graphics.Insets;
import android.graphics.Rect;
import android.os.Build;
import android.view.WindowInsets;
import android.widget.FrameLayout;

/** Keeps the web content above the IME even when adjustResize is ignored. */
final class KeyboardLayout extends FrameLayout {
    private final Activity activity;
    private final Rect visibleFrame = new Rect();
    private final int[] location = new int[2];
    private final int minimumKeyboardHeight;
    private int keyboardTop = Integer.MAX_VALUE;

    KeyboardLayout(Activity activity) {
        super(activity);
        this.activity = activity;
        minimumKeyboardHeight = Math.round(100 * getResources().getDisplayMetrics().density);
        setOnApplyWindowInsetsListener((view, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                boolean visible = insets.isVisible(WindowInsets.Type.ime());
                int bottom = activity.getWindowManager().getCurrentWindowMetrics().getBounds().bottom;
                keyboardTop = visible ? bottom - insets.getInsets(WindowInsets.Type.ime()).bottom
                    : Integer.MAX_VALUE;
                updateSpace();
                // Physical layout now owns IME avoidance; newer WebViews must not apply it twice.
                return new WindowInsets.Builder(insets)
                    .setInsets(WindowInsets.Type.ime(), Insets.NONE)
                    .setVisible(WindowInsets.Type.ime(), false).build();
            }
            updateSpace();
            return insets.replaceSystemWindowInsets(insets.getSystemWindowInsetLeft(),
                insets.getSystemWindowInsetTop(), insets.getSystemWindowInsetRight(),
                Math.min(insets.getStableInsetBottom(), insets.getSystemWindowInsetBottom()));
        });
        getViewTreeObserver().addOnGlobalLayoutListener(this::updateSpace);
    }

    private void updateSpace() {
        if (getHeight() == 0) return;
        getLocationOnScreen(location);
        getWindowVisibleDisplayFrame(visibleFrame);
        int bottom = location[1] + getHeight();
        int overlap = bottom - keyboardTop;
        if (keyboardTop == Integer.MAX_VALUE) {
            // Older WebViews/OEM windows can omit IME insets but still expose the visible frame.
            overlap = visibleFrame.bottom > location[1] ? bottom - visibleFrame.bottom : 0;
            if (overlap < minimumKeyboardHeight) overlap = 0;
        }
        int padding = Math.max(0, Math.min(overlap, getHeight()));
        if (getPaddingBottom() != padding) setPadding(0, 0, 0, padding);
    }
}
