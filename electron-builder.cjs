const {readFileSync,existsSync}=require('node:fs')
const publisherName=process.env.ATELIER_PUBLISHER
module.exports={
 appId:'fr.atelier.electronique',
 productName:'L’Atelier',
 directories:{output:'release/v'+require('./package.json').version},
 files:['dist/**/*','src/main/**/*','src/preload/**/*','package.json'],
 ...(process.platform==='win32'&&process.arch==='x64'&&existsSync('node_modules/electron/dist/electron.exe')?{electronDist:'node_modules/electron/dist'}:{}),
 npmRebuild:false,
 artifactName:'Atelier-${version}-x64.${ext}',
 win:{target:'nsis',icon:'public/atelier.ico',verifyUpdateCodeSignature:true,
  ...(publisherName?{signtoolOptions:{publisherName},forceCodeSigning:true}:{})},
 nsis:{oneClick:true,perMachine:false,deleteAppDataOnUninstall:false,runAfterFinish:true},
 publish:[{provider:'github',owner:'Romanusony',repo:'L-Atelier',private:false}],
 releaseInfo:{releaseNotes:readFileSync('docs/version.md','utf8')}
}
