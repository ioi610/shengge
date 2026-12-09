"""Sign a CI-produced release APK locally; the signing key never enters the repository."""
import argparse, hashlib, os, pathlib, secrets, subprocess
p=argparse.ArgumentParser();p.add_argument('apk',type=pathlib.Path);p.add_argument('--apksigner',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);args=p.parse_args()
root=pathlib.Path.home()/'.config/shengge/android-signing';root.mkdir(parents=True,exist_ok=True);root.chmod(0o700)
key=root/'release.p12';password=root/'password'
if key.exists()!=password.exists():raise SystemExit('Incomplete signing backup. Restore the original key/password pair; do not rotate automatically.')
if not key.exists():
 with password.open('x') as f:f.write(secrets.token_urlsafe(48)+'\n')
 password.chmod(0o600)
 subprocess.run(['keytool','-genkeypair','-keystore',str(key),'-storetype','PKCS12','-storepass:file',str(password),'-alias','shengge','-keyalg','RSA','-keysize','3072','-validity','10000','-dname','CN=Shengge Android'],check=True)
 key.chmod(0o600)
args.out.parent.mkdir(parents=True,exist_ok=True)
subprocess.run(['java','-jar',str(args.apksigner),'sign','--ks',str(key),'--ks-key-alias','shengge','--ks-pass','file:'+str(password),'--v4-signing-enabled','false','--out',str(args.out),str(args.apk)],check=True)
subprocess.run(['java','-jar',str(args.apksigner),'verify','--verbose','--print-certs',str(args.out)],check=True)
print('SHA256',hashlib.file_digest(args.out.open('rb'),'sha256').hexdigest(),args.out)
print('Keep an encrypted backup of the signing directory:',root)
