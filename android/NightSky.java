package online.draftworks.dusk.community;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Shader;
import android.view.View;
import java.util.Random;

/** A small, resolution-independent version of the Dusk ridgeline. */
final class NightSky extends View {
    private final Paint brush = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path path = new Path();
    private final Random random = new Random();

    NightSky(Context context) { super(context); }

    @Override protected void onDraw(Canvas c) {
        float w = getWidth(), h = getHeight();
        if (w == 0 || h == 0) return;
        int fill = 0xff080f1b;
        brush.setShader(new LinearGradient(0, 0, 0, h,
                new int[]{fill,0xff102857,0xff375eb1,0xffda94a7,0xff1a366a,fill},
                new float[]{0,.29f,.53f,.68f,.76f,1}, Shader.TileMode.CLAMP));
        c.drawRect(0,0,w,h,brush);
        brush.setShader(null);
        random.setSeed(22);
        for (int i=0; i<105; i++) {
            brush.setColor(0xffd8edff);
            brush.setAlpha(32 + random.nextInt(165));
            c.drawCircle(w*random.nextFloat(), h*random.nextFloat()*.56f,
                    (.001f+random.nextFloat()*.004f)*h,brush);
        }
        float x = w*.63f, y = h*.32f, radius = h*.19f;
        path.reset();
        path.addCircle(x,y,radius,Path.Direction.CW);
        Path shade = new Path();
        shade.addCircle(x-radius*.23f,y-radius*.22f,radius,Path.Direction.CW);
        path.op(shade,Path.Op.DIFFERENCE);
        brush.setColor(0xffedf8ff);
        c.drawPath(path,brush);
        ridge(c,0xff294878,.61f,.55f,.68f,.59f,.66f,.56f,.64f,.60f,.7f,.64f,.66f,.58f,.63f,.51f,.59f);
        ridge(c,0xff142e56,.44f,.54f,.41f,.58f,.64f,.72f,.68f,.73f,.78f,.73f,.64f,.61f,.53f,.35f,.56f);
        ridge(c,0xff0e203c,.55f,.66f,.62f,.70f,.75f,.8f,.85f,.9f,.81f,.77f,.7f,.69f,.6f,.55f);
        ridge(c,fill,.60f,.69f,.75f,.76f,.85f,.89f,.94f,.96f,.87f,.84f,.75f,.72f,.62f);
    }

    private void ridge(Canvas c,int color,float... points) {
        float w = getWidth(), h = getHeight();
        path.reset();
        path.moveTo(0,h);
        for (int i=0;i<points.length-1;i++) {
            for (int j=0;j<16;j++) {
                float p=j/16f;
                float t=points[i]+(points[i+1]-points[i])*p+(random.nextFloat()-.5f)*.015f;
                path.lineTo((i+p)*w/(points.length-1),h*t);
            }
        }
        path.lineTo(w,h*points[points.length-1]);
        path.lineTo(w,h);
        path.close();
        brush.setColor(color);
        c.drawPath(path,brush);
    }
}
