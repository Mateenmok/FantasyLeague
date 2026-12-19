#!/bin/sh
set -eu

# Keep the existing league URLs and the shared title-screen access handler.
mkdir -p public/season2
cp -R season1/*.html season1/css season1/data season1/fonts season1/images season1/js public/
cp season2/landing/* public/
cp -R season2/home/* public/season2/
