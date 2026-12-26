const fs = require('node:fs');
const path = require('node:path');

const cmakePath = path.join(__dirname, '..', 'node_modules', 'expo-modules-core', 'android', 'cmake', 'worklets.cmake');
if (!fs.existsSync(cmakePath)) {
  console.log('expo-modules-core Worklets integration is absent. Skipping native compatibility patch.');
  process.exit(0);
}

let cmake = fs.readFileSync(cmakePath, 'utf8');
if (cmake.includes('WORKLETS_STABLE_API_TARGET')) {
  console.log('expo-modules-core Worklets stable API target is already configured.');
} else {
  const anchor = 'add_library(\n  expo-modules-worklets\n  SHARED\n  ${worklets_sources}\n)';
  if (!cmake.includes(anchor)) {
    console.error('Unexpected expo-modules-core CMake layout. Worklets compatibility patch was not applied.');
    process.exit(1);
  }
  cmake = cmake.replace(anchor, `${anchor}\n\n# Match the stable C++ API target declared by the installed react-native-worklets package.\ntarget_compile_definitions(expo-modules-worklets PRIVATE "WORKLETS_STABLE_API_TARGET=\\\"0.14.0\\\"")`);
  fs.writeFileSync(cmakePath, cmake);
  console.log('Configured expo-modules-core for react-native-worklets stable C++ API 0.14.0.');
}

for (const [packageName, projectName] of [['react-native-reanimated', 'Reanimated'], ['react-native-worklets', 'Worklets']]) {
  const cmakePath = path.join(__dirname, '..', 'node_modules', packageName, 'android', 'CMakeLists.txt');
  if (!fs.existsSync(cmakePath)) continue;

  let cmake = fs.readFileSync(cmakePath, 'utf8');
  const projectLine = `project(${projectName})`;
  const minimumLine = 'cmake_minimum_required(VERSION 3.16)';
  if (!cmake.includes(projectLine) || !cmake.includes(minimumLine)) {
    console.error(`Unexpected ${packageName} CMake layout. Windows object path workaround was not applied.`);
    process.exit(1);
  }

  cmake = cmake.replace(/\n?# Keep generated Ninja object paths below Windows path-length limits(?: on the Windows CMake host)?\.\nset\(CMAKE_OBJECT_PATH_MAX \d+\)\n?/g, '\n');
  cmake = cmake.replace(/\n?set\(CMAKE_OBJECT_PATH_MAX \d+\)\n?/g, '\n');
  cmake = cmake.split(projectLine).join('');
  cmake = cmake.replace(/^cmake_minimum_required\(VERSION 3\.16\)\s*$/m, '');
  cmake = `${minimumLine}\n${projectLine}\n\n# Hash long Windows native object paths before creating Ninja targets.\nset(CMAKE_OBJECT_PATH_MAX 260)\n\n${cmake.trimStart()}`;

  if (cmake.includes('if(WIN32)')) {
    console.error(`The ${packageName} object path workaround is unexpectedly platform-guarded.`);
    process.exit(1);
  }
  fs.writeFileSync(cmakePath, cmake);
  console.log(`Configured ${packageName} to hash long Windows object paths.`);
}

const appSetupCmakePath = path.join(__dirname, '..', 'node_modules', 'react-native', 'ReactAndroid', 'cmake-utils', 'default-app-setup', 'CMakeLists.txt');
if (fs.existsSync(appSetupCmakePath)) {
  let appSetupCmake = fs.readFileSync(appSetupCmakePath, 'utf8');
  const minimumLine = 'cmake_minimum_required(VERSION 3.13)';
  if (!appSetupCmake.includes(minimumLine)) {
    console.error('Unexpected React Native default app CMake layout. Native object path workaround was not applied.');
    process.exit(1);
  }
  appSetupCmake = appSetupCmake.replace(/\n?# Keep generated Ninja object paths below Windows path-length limits\.\nset\(CMAKE_OBJECT_PATH_MAX \d+\)\n?/g, '\n');
  appSetupCmake = appSetupCmake.replace(/\n?set\(CMAKE_OBJECT_PATH_MAX \d+\)\n?/g, '\n');
  appSetupCmake = appSetupCmake.replace(minimumLine, `${minimumLine}\n\n# Keep generated Ninja object paths below Windows path-length limits.\nset(CMAKE_OBJECT_PATH_MAX 260)`);
  fs.writeFileSync(appSetupCmakePath, appSetupCmake);
  console.log('Configured React Native autolink CMake targets to hash long Windows object paths.');
}

const androidAppBuildPath = path.join(__dirname, '..', 'mobile', 'android', 'app', 'build.gradle');
if (fs.existsSync(androidAppBuildPath)) {
  let androidAppBuild = fs.readFileSync(androidAppBuildPath, 'utf8');
  const stagingSetting = 'buildStagingDirectory = file("$rootDir/../.cxx")';
  if (!androidAppBuild.includes(stagingSetting)) {
    const androidBlock = /^android \{\s*$/m;
    if (!androidBlock.test(androidAppBuild)) {
      console.error('Unexpected Android app Gradle layout. Short native staging path was not configured.');
      process.exit(1);
    }
    androidAppBuild = androidAppBuild.replace(androidBlock, `android {\n    externalNativeBuild {\n        cmake {\n            ${stagingSetting}\n        }\n    }`);
    fs.writeFileSync(androidAppBuildPath, androidAppBuild);
  }
  console.log('Configured Android native staging output at mobile/.cxx to keep Windows paths below MAX_PATH.');
}



