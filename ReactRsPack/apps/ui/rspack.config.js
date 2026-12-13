const { NxAppRspackPlugin } = require('@nx/rspack/app-plugin');
const { NxReactRspackPlugin } = require('@nx/rspack/react-plugin');
const CompressionPlugin = require('compression-webpack-plugin');
const path = require('node:path');
const zlib = require('node:zlib');

const skipRuntimeConfig = /env-config(.*)\.js$/;

const configuration = process.env.NX_TASK_TARGET_CONFIGURATION;
const isProd =
  configuration === 'production' ||
  (configuration !== 'development' && process.env.NODE_ENV === 'production');

/**
 * @type {import('@rspack/core').Configuration}
 */
module.exports = {
  entry: {
    'env-config': path.resolve(__dirname, 'src/config.ts'),
    main: path.resolve(__dirname, 'src/main.tsx'),
  },
  output: {
    path: path.join(__dirname, '../../dist/apps/ui'),
  },
  devServer: {
    port: 4200,
    headers: { 'Access-Control-Allow-Origin': '*' },
    historyApiFallback: {
      index: '/index.html',
      disableDotRule: true,
      htmlAcceptHeaders: ['text/html', 'application/xhtml+xml'],
    },
  },
  plugins: [
    new NxAppRspackPlugin({
      target: 'web',
      tsConfig: './tsconfig.app.json',
      main: './src/main.tsx',
      index: './src/index.html',
      baseHref: false,
      assets: ['./src/favicon.ico', './src/assets'],
      mode: isProd ? 'production' : 'development',
      optimization: isProd,
      sourceMap: !isProd,
      outputHashing: 'all',
    }),
    new NxReactRspackPlugin(),
    new CompressionPlugin({
      algorithm: 'gzip',
      exclude: skipRuntimeConfig,
      threshold: 1024,
      compressionOptions: { level: 9 },
    }),
    new CompressionPlugin({
      algorithm: 'brotliCompress',
      exclude: skipRuntimeConfig,
      threshold: 1024,
      compressionOptions: {
        params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 },
      },
    }),
    ...(typeof zlib.zstdCompress === 'function'
      ? [
          new CompressionPlugin({
            filename: '[path][base].zst',
            algorithm(input, options, callback) {
              zlib.zstdCompress(
                input,
                {
                  params: {
                    [zlib.constants.ZSTD_c_compressionLevel]:
                      options.level ?? 19,
                  },
                },
                callback,
              );
            },
            exclude: skipRuntimeConfig,
            threshold: 1024,
            compressionOptions: { level: 19 },
          }),
        ]
      : []),
  ],
};
