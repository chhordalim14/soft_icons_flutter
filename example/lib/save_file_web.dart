import 'dart:js_interop';
import 'dart:typed_data';

@JS('Blob')
extension type _Blob._(JSObject _) implements JSObject {
  external _Blob(JSArray<JSAny> parts, _BlobOptions options);
}

extension type _BlobOptions._(JSObject _) implements JSObject {
  external factory _BlobOptions({String type});
}

@JS('URL.createObjectURL')
external String _createUrl(_Blob blob);

@JS('URL.revokeObjectURL')
external void _revokeUrl(String url);

extension type _Link._(JSObject _) implements JSObject {
  external set href(String value);
  external set download(String value);
  external void click();
}

@JS('document.createElement')
external _Link _createElement(String tag);

/// Hands a file to the browser, which puts it in the downloads folder.
void Function(String name, Uint8List bytes, String type)? saveFile =
    (name, bytes, type) {
  final url =
      _createUrl(_Blob(<JSAny>[bytes.toJS].toJS, _BlobOptions(type: type)));
  _createElement('a')
    ..href = url
    ..download = name
    ..click();
  Future<void>.delayed(const Duration(seconds: 30), () => _revokeUrl(url));
};
