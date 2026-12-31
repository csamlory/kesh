package com.csamlory.kesh;

import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.provider.DocumentsContract.Document;

import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/** Writes backup copies into the folder the person chose, keeping the newest four. */
class AutoBackup {
    static Uri folder(Context context) {
        String saved = context.getSharedPreferences("backup", Context.MODE_PRIVATE).getString("folder", null);
        return saved == null ? null : Uri.parse(saved);
    }

    static void remember(Context context, Uri tree) {
        context.getContentResolver().takePersistableUriPermission(tree,
                Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        context.getSharedPreferences("backup", Context.MODE_PRIVATE).edit().putString("folder", tree.toString()).apply();
    }

    static void forget(Context context) {
        context.getSharedPreferences("backup", Context.MODE_PRIVATE).edit().remove("folder").apply();
    }

    static boolean write(Context context, String data, String name) {
        Uri tree = folder(context);
        if (tree == null) return false;
        try {
            Uri parent = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree));
            Uri file = DocumentsContract.createDocument(context.getContentResolver(), parent, "application/json", name);
            if (file == null) return false;
            try (OutputStream out = context.getContentResolver().openOutputStream(file, "wt")) {
                out.write(data.getBytes(StandardCharsets.UTF_8));
            }
            prune(context, tree);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    // Only files that this class made are ever removed.
    private static void prune(Context context, Uri tree) {
        Uri children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree));
        List<String[]> mine = new ArrayList<>();
        try (Cursor rows = context.getContentResolver().query(children,
                new String[] {Document.COLUMN_DOCUMENT_ID, Document.COLUMN_DISPLAY_NAME}, null, null, null)) {
            while (rows != null && rows.moveToNext()) {
                String name = rows.getString(1);
                if (name != null && name.startsWith("kesh-auto-")) mine.add(new String[] {name, rows.getString(0)});
            }
            Collections.sort(mine, (a, b) -> b[0].compareTo(a[0]));
            for (int i = 4; i < mine.size(); i++) {
                DocumentsContract.deleteDocument(context.getContentResolver(),
                        DocumentsContract.buildDocumentUriUsingTree(tree, mine.get(i)[1]));
            }
        } catch (Exception ignored) {
            // An extra old copy does no harm.
        }
    }
}
