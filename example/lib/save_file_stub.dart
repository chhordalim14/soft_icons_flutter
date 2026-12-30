import 'dart:typed_data';

/// Browsers can save files. Other platforms copy the code instead.
void Function(String name, Uint8List bytes, String type)? saveFile;
