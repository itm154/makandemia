{
  pkgs,
  lib,
  config,
  inputs,
  ...
}:

{
  dotenv.enable = true;

  languages = {
    javascript = {
      enable = true;
      lsp.enable = true;
      pnpm.enable = true;
    };
  };

  packages = with pkgs; [
    tailwindcss-language-server
    vscode-css-languageserver
    emmet-language-server
    prettierd
  ];

  git-hooks.hooks = {
    nixfmt.enable = true;
    prettier.enable = true;
    sleek = {
      enable = true;
      name = "sleek";
      entry = "${pkgs.sleek}/bin/sleek";
      files = "\\.sql$";
    };
  };
}
