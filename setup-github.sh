#!/bin/bash

echo "🔐 Configuração do GitHub para DSaaS"
echo ""
echo "Escolha o método de autenticação:"
echo ""
echo "1) SSH (Recomendado) - Mais seguro"
echo "2) HTTPS com Token - Mais simples"
echo "3) Configurar manualmente depois"
echo ""
read -p "Escolha (1-3): " choice

case $choice in
  1)
    echo ""
    echo "📝 Configurando SSH..."
    echo ""

    # Gerar chave SSH
    if [ ! -f ~/.ssh/id_ed25519 ]; then
      echo "Gerando nova chave SSH..."
      ssh-keygen -t ed25519 -C "talles.nicacio@gmail.com" -f ~/.ssh/id_ed25519 -N ""
      echo ""
      echo "✅ Chave SSH gerada!"
    else
      echo "✅ Chave SSH já existe"
    fi

    # Iniciar ssh-agent
    eval "$(ssh-agent -s)"
    ssh-add ~/.ssh/id_ed25519

    # Mostrar chave pública
    echo ""
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo "📋 Copie a chave pública abaixo:"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo ""
    cat ~/.ssh/id_ed25519.pub
    echo ""
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo ""
    echo "📌 PASSOS:"
    echo "1. Copie a chave acima (Ctrl+Shift+C)"
    echo "2. Abra: https://github.com/settings/ssh/new"
    echo "3. Cole a chave no campo 'Key'"
    echo "4. Dê um título (ex: 'Ubuntu Desktop')"
    echo "5. Clique em 'Add SSH key'"
    echo ""
    read -p "Pressione ENTER depois de adicionar a chave no GitHub..."

    # Testar conexão
    echo ""
    echo "🧪 Testando conexão com GitHub..."
    ssh-keyscan github.com >> ~/.ssh/known_hosts 2>/dev/null

    # Fazer push
    echo ""
    echo "📤 Fazendo push para o GitHub..."
    git push -u origin main

    if [ $? -eq 0 ]; then
      echo ""
      echo "✅ Push realizado com sucesso!"
      echo "🌐 Acesse: https://github.com/tallesnicacio/DSaaS"
    else
      echo ""
      echo "❌ Erro ao fazer push. Verifique se você adicionou a chave SSH no GitHub."
    fi
    ;;

  2)
    echo ""
    echo "🔑 Configurando HTTPS com Token..."
    echo ""
    echo "📌 PASSOS:"
    echo "1. Abra: https://github.com/settings/tokens/new"
    echo "2. Marque: 'repo' e 'workflow'"
    echo "3. Gere o token e copie"
    echo ""
    read -p "Cole seu token aqui: " token

    if [ -z "$token" ]; then
      echo "❌ Token não fornecido"
      exit 1
    fi

    # Configurar remote com token
    git remote set-url origin "https://tallesnicacio:${token}@github.com/tallesnicacio/DSaaS.git"

    # Fazer push
    echo ""
    echo "📤 Fazendo push para o GitHub..."
    git push -u origin main

    if [ $? -eq 0 ]; then
      echo ""
      echo "✅ Push realizado com sucesso!"
      echo "🌐 Acesse: https://github.com/tallesnicacio/DSaaS"

      # Remover token do remote por segurança
      git remote set-url origin "https://github.com/tallesnicacio/DSaaS.git"

      # Configurar credential helper
      git config credential.helper store
    else
      echo ""
      echo "❌ Erro ao fazer push. Verifique o token."
    fi
    ;;

  3)
    echo ""
    echo "📝 Ok! Você pode fazer o push manualmente depois:"
    echo ""
    echo "Via SSH:"
    echo "  git push -u origin main"
    echo ""
    echo "Via HTTPS:"
    echo "  git remote set-url origin https://github.com/tallesnicacio/DSaaS.git"
    echo "  git push -u origin main"
    echo ""
    echo "Consulte GITHUB_PUSH.md para mais detalhes."
    ;;

  *)
    echo "Opção inválida"
    exit 1
    ;;
esac
