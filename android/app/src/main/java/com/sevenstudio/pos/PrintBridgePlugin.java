package com.sevenstudio.pos;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

@CapacitorPlugin(name = "PrintBridge")
public class PrintBridgePlugin extends Plugin {

    @PluginMethod
    public void saveImageToGallery(PluginCall call) {
        String base64Data = call.getString("base64");
        String filename = call.getString("filename", "nota-" + System.currentTimeMillis() + ".jpg");

        if (base64Data == null || base64Data.isEmpty()) {
            call.reject("Data gambar base64 kosong.");
            return;
        }

        try {
            if (base64Data.contains(",")) {
                base64Data = base64Data.substring(base64Data.indexOf(",") + 1);
            }
            byte[] imageBytes = Base64.decode(base64Data, Base64.DEFAULT);

            ContentResolver resolver = getContext().getContentResolver();
            ContentValues contentValues = new ContentValues();
            contentValues.put(MediaStore.MediaColumns.DISPLAY_NAME, filename);
            contentValues.put(MediaStore.MediaColumns.MIME_TYPE, "image/jpeg");
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                contentValues.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/SevenStudio");
                contentValues.put(MediaStore.MediaColumns.IS_PENDING, 1);
            }

            Uri imageUri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, contentValues);
            if (imageUri == null) {
                call.reject("Gagal membuat entri penyimpanan MediaStore.");
                return;
            }

            try (OutputStream fos = resolver.openOutputStream(imageUri)) {
                if (fos != null) {
                    fos.write(imageBytes);
                    fos.flush();
                }
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                contentValues.clear();
                contentValues.put(MediaStore.MediaColumns.IS_PENDING, 0);
                resolver.update(imageUri, contentValues, null, null);
            }

            JSObject ret = new JSObject();
            ret.put("success", true);
            ret.put("uri", imageUri.toString());
            ret.put("filename", filename);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Gagal menyimpan berkas ke penyimpanan perangkat: " + e.getMessage());
        }
    }

    @PluginMethod
    public void openWithPrintApp(PluginCall call) {
        String base64Data = call.getString("base64");
        String filename = call.getString("filename", "nota-print.jpg");
        String targetPackage = call.getString("targetPackage", ""); // e.g. "ru.a402d.rawbtprinter"

        if (base64Data == null || base64Data.isEmpty()) {
            call.reject("Data gambar base64 kosong.");
            return;
        }

        try {
            if (base64Data.contains(",")) {
                base64Data = base64Data.substring(base64Data.indexOf(",") + 1);
            }
            byte[] imageBytes = Base64.decode(base64Data, Base64.DEFAULT);

            File cacheDir = new File(getContext().getCacheDir(), "receipts");
            if (!cacheDir.exists()) {
                cacheDir.mkdirs();
            }
            File imageFile = new File(cacheDir, filename);
            try (FileOutputStream fos = new FileOutputStream(imageFile)) {
                fos.write(imageBytes);
                fos.flush();
            }

            Uri contentUri = FileProvider.getUriForFile(
                getContext(), 
                getContext().getPackageName() + ".fileprovider", 
                imageFile
            );

            Intent intent = new Intent(Intent.ACTION_SEND);
            intent.setType("image/jpeg");
            intent.putExtra(Intent.EXTRA_STREAM, contentUri);
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            PackageManager pm = getContext().getPackageManager();

            if (targetPackage != null && !targetPackage.isEmpty()) {
                try {
                    pm.getPackageInfo(targetPackage, 0);
                    intent.setPackage(targetPackage);
                    getActivity().startActivity(intent);
                    JSObject ret = new JSObject();
                    ret.put("success", true);
                    ret.put("launchedPackage", targetPackage);
                    call.resolve(ret);
                    return;
                } catch (PackageManager.NameNotFoundException e) {
                    JSObject ret = new JSObject();
                    ret.put("success", false);
                    ret.put("installed", false);
                    ret.put("targetPackage", targetPackage);
                    ret.put("message", "Aplikasi target (" + targetPackage + ") belum terpasang pada perangkat ini.");
                    call.resolve(ret);
                    return;
                }
            }

            // Launch native Android chooser
            Intent chooser = Intent.createChooser(intent, "Buka Nota dengan Aplikasi Cetak");
            chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(chooser);

            JSObject ret = new JSObject();
            ret.put("success", true);
            ret.put("chooserOpened", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Gagal meluncurkan aplikasi cetak: " + e.getMessage());
        }
    }

    @PluginMethod
    public void isPackageInstalled(PluginCall call) {
        String packageName = call.getString("packageName");
        if (packageName == null || packageName.isEmpty()) {
            call.reject("Nama paket tidak boleh kosong.");
            return;
        }
        try {
            getContext().getPackageManager().getPackageInfo(packageName, 0);
            JSObject ret = new JSObject();
            ret.put("installed", true);
            call.resolve(ret);
        } catch (PackageManager.NameNotFoundException e) {
            JSObject ret = new JSObject();
            ret.put("installed", false);
            call.resolve(ret);
        }
    }
}
