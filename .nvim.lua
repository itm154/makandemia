vim.lsp.enable("phpantom_lsp")
vim.lsp.enable("ts_ls")
vim.lsp.enable("tailwindcss")

vim.lsp.config("emmet_language_server", {
	filetypes = { "html", "css", "javascript", "javascriptreact" },
})
vim.lsp.enable("emmet_language_server")
