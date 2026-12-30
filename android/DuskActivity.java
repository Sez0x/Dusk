package online.draftworks.dusk.community;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;

import android.content.ClipboardManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.PersistableBundle;
import android.text.InputType;
import android.text.TextUtils;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.PopupMenu;
import android.widget.ScrollView;
import android.widget.SeekBar;
import android.widget.TextView;
import android.widget.Toast;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import static android.view.ViewGroup.LayoutParams.MATCH_PARENT;
import static android.view.ViewGroup.LayoutParams.WRAP_CONTENT;

/** All UI and conversation state lives on the main thread. */
public final class DuskActivity extends Activity {
    private static final int BG = 0xff080f1b, PANEL = 0xff131f31, ACTIVE = 0xff224064;
    private static final int LINE = 0xff30435d, WHITE = 0xfff0f6ff, SOFT = 0xffabbdd6;
    private static final int BLUE = 0xff93caff, RED = 0xffffb5b7;
    private static final int COPY = 1, SETTINGS = 2, GUIDE = 3;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final ExecutorService workers = Executors.newFixedThreadPool(2);
    private SharedPreferences preferences;
    private LinearLayout root;
    private EditText field;
    private Session session;
    private Ollama request;
    private AlertDialog modal;
    private String error = "";
    private boolean settings, destroyed;
    private Runnable timeout;

    private static final class Conversation {
        final ArrayList<Ollama.Turn> turns = new ArrayList<>();
        String draft = "";
        boolean used() { return !turns.isEmpty() || !draft.isEmpty(); }
    }

    private static final class Session {
        String origin = "", model = "", address = "";
        Effort effort = Effort.MEDIUM;
        boolean code, editing;
        final ArrayList<String> models = new ArrayList<>();
        Conversation chat = new Conversation(), snippets = new Conversation();
        Conversation current() { return code ? snippets : chat; }
        boolean used() { return chat.used() || snippets.used(); }
        void reset() {
            chat = new Conversation();
            snippets = new Conversation();
            code = false;
        }
    }

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        preferences = getSharedPreferences("dusk", MODE_PRIVATE);
        root = column();
        root.setBackgroundColor(BG);
        root.setFocusableInTouchMode(true);
        root.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        getWindow().setStatusBarColor(BG);
        getWindow().setNavigationBarColor(BG);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets edges = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.ime() | WindowInsets.Type.displayCutout());
                v.setPadding(edges.left,edges.top,edges.right,edges.bottom);
                return insets;
            });
        }
        setContentView(root);
        session = (Session) getLastNonConfigurationInstance();
        if (session == null) {
            session = new Session();
            session.address = preferences.getString("origin","");
            session.model = preferences.getString("model","");
            session.editing = true;
            if (!session.address.isEmpty()) {
                connect(session.address);
                return;
            }
        }
        drawScreen();
    }

    @Override public Object onRetainNonConfigurationInstance() {
        saveDraft();
        stop();
        return session;
    }

    @Override protected void onDestroy() {
        destroyed = true;
        stop();
        workers.shutdownNow();
        if (modal != null) modal.dismiss();
        super.onDestroy();
    }

    @Override public void onBackPressed() {
        if (session.editing && !session.origin.isEmpty()) {
            stop();
            showChat();
        } else if (request != null) {
            stop();
            drawScreen();
        } else super.onBackPressed();
    }

    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }
    private LinearLayout column() { return box(LinearLayout.VERTICAL); }
    private LinearLayout row() { return box(LinearLayout.HORIZONTAL); }

    private LinearLayout box(int direction) {
        LinearLayout v = new LinearLayout(this);
        v.setOrientation(direction);
        v.setGravity(Gravity.CENTER_VERTICAL);
        return v;
    }

    private void add(LinearLayout parent, View v, int width, int height, float weight) {
        parent.addView(v,new LinearLayout.LayoutParams(width,height,weight));
    }

    private void block(LinearLayout parent, View v, int top) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(MATCH_PARENT,WRAP_CONTENT);
        lp.topMargin = dp(top);
        parent.addView(v,lp);
    }

    private GradientDrawable shape(int color, int radius, boolean border) {
        GradientDrawable bg = new GradientDrawable();
        bg.setCornerRadius(dp(radius));
        bg.setColor(color);
        if (border) bg.setStroke(dp(1),LINE);
        return bg;
    }

    private TextView text(String label, int size, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(label);
        t.setTextSize(size);
        t.setTextColor(color);
        t.setTypeface(Typeface.create(bold ? "sans-serif-medium" : "sans-serif", Typeface.NORMAL));
        t.setLineSpacing(0,1.1f);
        return t;
    }

    private Button button(String title, int background, int color, Runnable action) {
        Button b = new Button(this);
        b.setText(title);
        b.setAllCaps(false);
        b.setTextSize(14);
        b.setTextColor(color);
        b.setTypeface(Typeface.create("sans-serif-medium",Typeface.NORMAL));
        b.setLetterSpacing(0);
        b.setMinWidth(0);
        b.setMinimumWidth(0);
        b.setMinHeight(dp(48));
        b.setMinimumHeight(dp(48));
        b.setPadding(dp(11),dp(7),dp(11),dp(7));
        b.setStateListAnimator(null);
        b.setBackground(new RippleDrawable(ColorStateList.valueOf(0x42b2ddff),
                shape(background,14,false),shape(Color.WHITE,14,false)));
        b.setOnClickListener(v -> action.run());
        return b;
    }

    private void disable(View view) { view.setEnabled(false); view.setAlpha(.45f); }

    private EditText editor(String value, String hint, boolean url) {
        EditText input = new EditText(this);
        input.setTextSize(16);
        input.setTextColor(WHITE);
        input.setHintTextColor(SOFT);
        input.setText(value);
        input.setHint(hint);
        input.setSaveEnabled(false);
        input.setMinHeight(dp(48));
        input.setBackground(shape(PANEL,14,true));
        input.setPadding(dp(13),dp(10),dp(13),dp(10));
        input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
                | (url ? InputType.TYPE_TEXT_VARIATION_URI : InputType.TYPE_TEXT_FLAG_MULTI_LINE));
        input.setImeOptions(EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING | EditorInfo.IME_FLAG_NO_EXTRACT_UI
                | (url ? EditorInfo.IME_ACTION_GO : EditorInfo.IME_ACTION_NONE));
        if (url) input.setSingleLine(true);
        else input.setMaxLines(getResources().getConfiguration().screenHeightDp < 450 ? 2 : 5);
        input.setSelection(value.length());
        return input;
    }

    private void saveDraft() {
        if (field==null || request!=null) return;
        if (settings) session.address = field.getText().toString();
        else session.current().draft = field.getText().toString();
    }

    private void drawScreen() {
        if (field != null) {
            getSystemService(InputMethodManager.class).hideSoftInputFromWindow(field.getWindowToken(),0);
        }
        settings = session.editing;
        root.removeAllViews();
        root.requestFocus();
        field = null;
        LinearLayout bar = row();
        bar.setPadding(dp(12),dp(4),dp(10),dp(4));
        int icon = getResources().getIdentifier("mark","drawable",getPackageName());
        ImageView mark = new ImageView(this);
        if (icon != 0) mark.setImageResource(icon);
        mark.setScaleType(ImageView.ScaleType.FIT_CENTER);
        mark.setScaleX(1.9f);
        mark.setScaleY(1.9f);
        add(bar,mark,dp(32),dp(48),0);
        TextView logo = text("Dusk",23,WHITE,true);
        logo.setLetterSpacing(-.045f);
        logo.setPadding(dp(4),0,0,0);
        add(bar,logo,0,WRAP_CONTENT,1);
        if (settings) {
            if (!session.origin.isEmpty()) bar.addView(button("Back",0,BLUE,()->onBackPressed()));
            else bar.addView(button("Setup guide",0,BLUE,this::guide));
        } else {
            Button fresh = button("New chat",0,SOFT,this::newChat);
            if (request != null) disable(fresh);
            bar.addView(fresh);
            Button menu = button("•••",0,WHITE,()->{});
            menu.setContentDescription("More options");
            menu.setOnClickListener(this::menu);
            add(bar,menu,dp(48),dp(48),0);
        }
        block(root,bar,0);
        if (settings) drawSettings();
        else drawChat();
    }

    private void drawSettings() {
        ScrollView scroll = new ScrollView(this);
        LinearLayout body = column();
        scroll.addView(body);
        add(root,scroll,MATCH_PARENT,0,1);
        int screen = getResources().getConfiguration().screenWidthDp;
        int margin = dp(Math.max(22,(screen-500)/2));
        add(body,new NightSky(this),MATCH_PARENT,dp(screen>500 ? 125 : 151),0);
        LinearLayout details = column();
        details.setPadding(margin,dp(12),margin,dp(24));
        block(body,details,0);
        block(details,text(session.origin.isEmpty()?"Connect to Ollama":"Server settings",27,WHITE,true),0);
        block(details,text("Use your own private HTTPS server. It receives your messages and any code you paste.",15,SOFT,false),8);
        TextView label = text("HTTPS server address",14,WHITE,true);
        block(details,label,23);
        field = editor(session.address,"https://…",true);
        field.setContentDescription("HTTPS server address");
        field.setOnEditorActionListener((v,action,event)->{
            if (action!=EditorInfo.IME_ACTION_GO || request!=null) return false;
            connect(v.getText().toString());
            return true;
        });
        block(details,field,8);
        if (!error.isEmpty()) {
            TextView warn=text(error,14,RED,false);
            warn.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
            block(details,warn,10);
        }
        if (request==null) {
            block(details,button("Connect",BLUE,BG,()->connect(field.getText().toString())),16);
        } else {
            disable(field);
            block(details,button("Stop connecting",ACTIVE,WHITE,()->{stop();drawScreen();}),16);
        }
        block(details,text("Only the server address and selected model are saved on this device. Chats stay in memory.",13,SOFT,false),17);
        if (!session.origin.isEmpty()) block(details,button("Setup guide",0,BLUE,this::guide),8);
        if (preferences.contains("origin") && request==null) {
            block(details,button("Forget server",0,RED,()->confirm("Forget server?",
                    "This removes the saved address, model, both conversations and drafts.", "Forget",()->{
                        stop();
                        preferences.edit().clear().apply();
                        session = new Session();
                        session.editing = true;
                        error = "";
                        drawScreen();
                    })),4);
        }
    }

    private void menu(View anchor) {
        PopupMenu popup = new PopupMenu(this,anchor);
        popup.getMenu().add(0,COPY,0,"Copy conversation").setEnabled(!session.current().turns.isEmpty());
        popup.getMenu().add(0,SETTINGS,1,"Server settings").setEnabled(request==null);
        popup.getMenu().add(0,GUIDE,2,"Setup guide");
        popup.setOnMenuItemClickListener(item->{
            if (item.getItemId()==COPY) {
                StringBuilder all = new StringBuilder();
                for (Ollama.Turn t : session.current().turns) {
                    if (all.length()>0) all.append("\n\n");
                    all.append("You\n").append(t.question).append("\n\nDusk\n").append(t.answer);
                }
                copy(all.toString());
            } else if (item.getItemId()==SETTINGS) {
                saveDraft();
                session.address=session.origin;
                session.editing=true;
                error="";
                drawScreen();
            } else guide();
            return true;
        });
        popup.show();
    }

    private void guide() {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse("https://draftworks.online/dusk/docs/android/")));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this,"Open draftworks.online/dusk/docs/android/ in a browser.",Toast.LENGTH_LONG).show();
        }
    }

    private void copy(String contents) {
        ClipData clip = ClipData.newPlainText("Dusk",contents);
        PersistableBundle flags = new PersistableBundle();
        flags.putBoolean("android.content.extra.IS_SENSITIVE",true);
        clip.getDescription().setExtras(flags);
        getSystemService(ClipboardManager.class).setPrimaryClip(clip);
        if (Build.VERSION.SDK_INT < 33) Toast.makeText(this,"Copied",Toast.LENGTH_SHORT).show();
    }

    private void confirm(String title, String description, String yes, Runnable action) {
        modal = new AlertDialog.Builder(this).setTitle(title).setMessage(description)
                .setNegativeButton("Cancel",null).setPositiveButton(yes,(d,i)->action.run()).show();
    }

    private void drawChat() {
        int width = getResources().getConfiguration().screenWidthDp;
        int margin = dp(Math.max(12,(width-680)/2));
        LinearLayout choices = row();
        choices.setPadding(margin,0,margin,dp(3));
        for (int i=0;i<2;i++) {
            final boolean code=i==1;
            Button mode=button(code?"Code":"Chat",code==session.code?ACTIVE:0,code==session.code?WHITE:SOFT,()->{
                if (code!=session.code) {
                    saveDraft();
                    session.code=code;
                    showChat();
                }
            });
            mode.setSelected(code==session.code);
            if (request!=null && !mode.isSelected()) disable(mode);
            choices.addView(mode);
        }
        String name = session.model.isEmpty() ? "Models" : session.model;
        Button picker=button(name+"  ▾",PANEL,BLUE,this::chooseModel);
        picker.setContentDescription("Choose model, "+name);
        picker.setSingleLine(true);
        picker.setEllipsize(TextUtils.TruncateAt.MIDDLE);
        if (request!=null) disable(picker);
        add(choices,picker,0,WRAP_CONTENT,1);
        block(root,choices,0);
        Conversation thread = session.current();
        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        LinearLayout log = column();
        int side=margin+dp(6);
        log.setPadding(side,dp(8),side,dp(10));
        scroll.addView(log);
        add(root,scroll,MATCH_PARENT,0,1);
        TextView host = text(session.origin.substring(8),12,SOFT,false);
        host.setGravity(Gravity.CENTER);
        host.setMaxLines(2);
        host.setEllipsize(TextUtils.TruncateAt.MIDDLE);
        if (thread.turns.isEmpty() && request==null) {
            add(log,new NightSky(this),MATCH_PARENT,dp(88),0);
            boolean empty=session.models.isEmpty();
            TextView title = text(empty?"No local models":session.code?"What are you building?":"How can I help?",23,WHITE,true);
            title.setGravity(Gravity.CENTER);
            block(log,title,14);
            TextView tip = text(empty ? "Install a model on your Ollama server, then refresh the list."
                    : session.code ? "Paste a snippet and describe the change. Dusk can’t access files on your computer."
                    : "Choose a model above and send your first message.",15,SOFT,false);
            tip.setGravity(Gravity.CENTER);
            tip.setPadding(dp(9),0,dp(9),0);
            block(log,tip,8);
            if (empty) block(log,button("Refresh models",ACTIVE,WHITE,this::refresh),16);
            block(log,host,17);
        } else {
            log.setGravity(Gravity.TOP);
            block(log,host,4);
            for (Ollama.Turn t:thread.turns) {
                question(log,t.question);
                TextView answer=text(t.answer,16,WHITE,false);
                answer.setTextIsSelectable(true);
                if (session.code) {
                    answer.setTypeface(Typeface.MONOSPACE);
                    answer.setTextSize(14);
                }
                block(log,answer,16);
                log.addView(button("Copy reply",0,BLUE,()->copy(t.answer)));
            }
            if (request!=null) {
                if (!refreshing) question(log,thread.draft);
                TextView wait=text(refreshing?"Refreshing models…":"Waiting for "+session.model+"…",14,BLUE,false);
                wait.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
                block(log,wait,16);
            }
            scroll.post(()->scroll.fullScroll(View.FOCUS_DOWN));
        }
        if (!error.isEmpty()) {
            TextView warn=text(error,14,RED,false);
            warn.setPadding(side,dp(4),side,dp(4));
            warn.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
            block(root,warn,0);
        }
        if (!session.model.isEmpty()) drawEffort(side);
        LinearLayout compose = row();
        compose.setPadding(margin,0,margin,dp(12));
        compose.setGravity(Gravity.BOTTOM);
        field = editor(request==null?thread.draft:"",session.code?"Paste code or ask…":"Message Dusk",false);
        field.setContentDescription(session.code?"Code message":"Chat message");
        add(compose,field,0,WRAP_CONTENT,1);
        Button send = request==null
                ? button("Send",BLUE,BG,this::send)
                : button("Stop",ACTIVE,WHITE,()->{stop();drawScreen();});
        if (request!=null) disable(field);
        else if (session.model.isEmpty()) { disable(send); disable(field); }
        LinearLayout.LayoutParams buttonParams = new LinearLayout.LayoutParams(WRAP_CONTENT,WRAP_CONTENT);
        buttonParams.leftMargin=dp(8);
        compose.addView(send,buttonParams);
        block(root,compose,0);
    }

    private void drawEffort(int side) {
        LinearLayout controls = row();
        controls.setPadding(side,0,side,0);
        controls.addView(text("Effort",14,SOFT,true));
        TextView level = text(session.effort.label,14,BLUE,true);
        level.setMinEms(4);
        level.setGravity(Gravity.END);
        SeekBar slider = new SeekBar(this);
        Effort[] levels = Effort.values();
        slider.setMax(levels.length-1);
        slider.setKeyProgressIncrement(1);
        slider.setProgress(session.effort.ordinal());
        slider.setThumbTintList(ColorStateList.valueOf(BLUE));
        slider.setProgressTintList(ColorStateList.valueOf(BLUE));
        slider.setProgressBackgroundTintList(ColorStateList.valueOf(LINE));
        GradientDrawable tick = shape(SOFT,2,false);
        tick.setSize(dp(4),dp(4));
        slider.setTickMark(tick);
        slider.setTooltipText("Adjust how deeply the model reasons. Models without thinking controls receive guidance.");
        slider.setContentDescription("Reasoning effort, "+session.effort.label);
        slider.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override public void onProgressChanged(SeekBar bar, int progress, boolean fromUser) {
                session.effort=levels[progress];
                level.setText(session.effort.label);
                bar.setContentDescription("Reasoning effort, "+session.effort.label);
            }
            @Override public void onStartTrackingTouch(SeekBar bar) {}
            @Override public void onStopTrackingTouch(SeekBar bar) {}
        });
        if (request!=null) disable(slider);
        add(controls,slider,0,dp(48),1);
        controls.addView(level);
        block(root,controls,0);
    }

    private void question(LinearLayout parent, String question) {
        TextView bubble = text(question,16,WHITE,false);
        bubble.setBackground(shape(ACTIVE,16,false));
        bubble.setPadding(dp(14),dp(10),dp(14),dp(10));
        bubble.setTextIsSelectable(true);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(WRAP_CONTENT,WRAP_CONTENT);
        lp.topMargin=dp(12);
        lp.leftMargin=dp(28);
        lp.gravity=Gravity.END;
        parent.addView(bubble,lp);
    }

    private void chooseModel() {
        saveDraft();
        String[] names = session.models.toArray(new String[0]);
        modal = new AlertDialog.Builder(this).setTitle("Choose model")
                .setSingleChoiceItems(names,session.models.indexOf(session.model),(d,i)->{
                    d.dismiss();
                    session.model=names[i];
                    remember();
                    showChat();
                }).setNegativeButton("Cancel",null)
                .setNeutralButton("Refresh models",(d,i)->refresh()).show();
    }

    private void newChat() {
        saveDraft();
        if (!session.current().used()) return;
        confirm("Start a new chat?", "This clears the current conversation and its draft.", "New chat",()->{
            if (session.code) session.snippets=new Conversation();
            else session.chat=new Conversation();
            showChat();
        });
    }

    private void remember() {
        preferences.edit().putString("origin",session.origin).putString("model",session.model).apply();
    }

    private void showChat() {
        session.editing=false;
        error="";
        drawScreen();
    }

    private void connect(String value) {
        if (request!=null) return;
        final String origin;
        session.address=value;
        try {
            origin=ServerAddress.parse(value);
        } catch (IllegalArgumentException problem) {
            error=problem.getMessage();
            drawScreen();
            return;
        }
        boolean changed=!origin.equals(session.origin);
        if (changed && session.used()) {
            confirm("Switch server?", "Connecting to a different server clears both chats and drafts. Only the model list will be requested.", "Switch",()->load(origin));
        } else load(origin);
    }

    private boolean refreshing;

    private void refresh() {
        saveDraft();
        load(session.origin);
    }

    private void load(String origin) {
        final boolean choosing=!session.editing;
        runRequest(origin,true,client->{
            List<String> names=client.models();
            return ()->{
                if (!origin.equals(session.origin)) {
                    session.reset();
                    if (!origin.equals(preferences.getString("origin",""))) session.model="";
                }
                session.origin=origin;
                session.address=origin;
                session.models.clear();
                session.models.addAll(names);
                if (!names.contains(session.model)) session.model=names.isEmpty()?"":names.get(0);
                remember();
                showChat();
                if (choosing && !names.isEmpty()) chooseModel();
            };
        });
    }

    private void send() {
        if (request!=null || session.model.isEmpty()) return;
        saveDraft();
        final Conversation thread = session.current();
        final String prompt = thread.draft;
        if (prompt.trim().isEmpty()) {
            field.setError("Enter a message.");
            return;
        }
        if (prompt.length()>Ollama.MAX_PROMPT || thread.turns.size()>=60) {
            field.setError(prompt.length()>Ollama.MAX_PROMPT ? "Use up to 16,384 characters."
                    : "This thread has 60 replies. Copy it and start a new chat.");
            return;
        }
        final boolean code=session.code;
        final String model=session.model;
        final Effort effort=session.effort;
        final List<Ollama.Turn> history=new ArrayList<>(thread.turns);
        runRequest(session.origin,false,client->{
            String reply=client.chat(model,history,prompt,code,effort);
            return ()->{
                thread.turns.add(new Ollama.Turn(prompt,reply));
                thread.draft="";
                showChat();
            };
        });
    }

    private interface Work {
        Runnable get(Ollama client) throws Exception;
    }

    private void runRequest(String origin, boolean models, Work work) {
        if (request!=null || destroyed) return;
        final Ollama client=new Ollama(origin);
        request=client;
        refreshing=models;
        error="";
        drawScreen();
        timeout=()->{
            if (request!=client || destroyed) return;
            stop();
            error="The request timed out. Check your server or try a smaller model.";
            drawScreen();
        };
        main.postDelayed(timeout,models?30_000:180_000);
        workers.execute(()->{
            try {
                Runnable result=work.get(client);
                main.post(()->complete(client,result));
            } catch (Exception problem) {
                String reason=problem instanceof Ollama.Problem ? problem.getMessage()
                        : "Invalid response. Check that the address points to Ollama.";
                main.post(()->complete(client,()->{error=reason;drawScreen();}));
            }
        });
    }

    private void complete(Ollama client, Runnable result) {
        // A stopped request must never populate a new chat or a different server.
        if (destroyed || request!=client) return;
        main.removeCallbacks(timeout);
        request=null;
        result.run();
    }

    private void stop() {
        if (request==null) return;
        Ollama previous=request;
        request=null;
        main.removeCallbacks(timeout);
        previous.cancel();
        error="";
    }
}
