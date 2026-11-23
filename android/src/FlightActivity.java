package tech.hzsys.defcon1.staging;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import java.io.*;
import java.util.Map;

public class FlightActivity extends Activity {
 private WebView view;
 private static final String HOST="defcon.invalid";
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  view=new WebView(this);setContentView(view);
  view.getSettings().setJavaScriptEnabled(true);view.getSettings().setDomStorageEnabled(true);
  view.getSettings().setAllowFileAccess(false);view.getSettings().setAllowContentAccess(false);
  view.setWebChromeClient(new WebChromeClient());
  view.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r){return !HOST.equals(r.getUrl().getHost());}
   @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest req){
    String path=req.getUrl().getPath();
    if(!HOST.equals(req.getUrl().getHost())||path==null||path.contains(".."))return missing();
    String name=path.equals("/")?"index.html":path.substring(1);
    String mime=name.endsWith(".mjs")||name.endsWith(".js")?"application/javascript":name.endsWith(".css")?"text/css":name.endsWith(".png")?"image/png":name.endsWith(".svg")?"image/svg+xml":name.endsWith(".html")?"text/html":"application/json";
    try{return new WebResourceResponse(mime,"UTF-8",getAssets().open("game/"+name));}catch(IOException e){return missing();}
   }
   private WebResourceResponse missing(){return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",null,null);}
  });
  view.loadUrl("https://"+HOST+"/");
 }
 @Override public void onPause(){view.evaluateJavascript("window.dispatchEvent(new Event('blur'))",null);view.onPause();super.onPause();}
 @Override public void onResume(){super.onResume();view.onResume();}
}
