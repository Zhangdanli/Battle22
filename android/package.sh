#!/bin/sh
# Build a sideloadable APK with the same local identity on every update.
set -eu
cd "$(dirname "$0")"
export ANDROID_HOME="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"
if [ -z "${JAVA_HOME:-}" ] && [ -x /usr/libexec/java_home ]; then
    export JAVA_HOME="$(/usr/libexec/java_home -v 17)"
fi
keys="$HOME/.android/tutu-arcade"
if [ ! -d "$keys" ]; then
    (
        umask 077
        mkdir -p "$keys"
        openssl rand -hex 32 > "$keys/signing-password"
        "${JAVA_HOME:+$JAVA_HOME/bin/}keytool" -genkeypair -alias tutu -keyalg RSA -keysize 3072 \
            -validity 10950 -storetype PKCS12 -keystore "$keys/tutu.p12" \
            -storepass:file "$keys/signing-password" -keypass:file "$keys/signing-password" \
            -dname "CN=Tutu Arcade" -noprompt
    )
fi
if [ ! -s "$keys/signing-password" ] || [ ! -s "$keys/tutu.p12" ]; then
    echo "签名文件不完整，请从备份恢复 $keys" >&2
    exit 1
fi
./gradlew :app:assembleRelease "$@"
apk=app/build/outputs/apk/release/app-release.apk
tools="$ANDROID_HOME/build-tools/36.0.0"
"$tools/apksigner" verify --verbose "$apk"
"$tools/zipalign" -c 4 "$apk"
cp "$apk" ../../图图大作战.apk
echo '完成，安装文件为项目上一级的「图图大作战.apk」。'
