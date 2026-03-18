# Salários — PDI Blips

## Visão Geral

Módulo de repositório salarial. Armazena e exibe dados salariais dos colaboradores com acesso restrito. Suporta importação em massa via documento (PDF/planilha), além de cadastro manual.

---

## Arquivos

| Arquivo | Descrição |
|---------|-----------|
| `src/pages/Salarios.tsx` | Página principal — tabela salarial com filtros e ações |
| `src/components/salarios/SalarioForm.tsx` | Formulário (Dialog) para criar/editar registro salarial individual |
| `src/components/salarios/ImportDocumentDialog.tsx` | Dialog para importação em massa via upload de documento |
| `src/hooks/useSalarios.ts` | CRUD de `pdi_salarios` via React Query |

---

## Contexto Técnico

### Tabela Envolvida

| Tabela | Descrição |
|--------|-----------|
| `pdi_salarios` | Registro salarial — campos: `colaborador_id`, `salario_base`, `cargo`, `data_vigencia`, `observacoes` |

### Controle de Acesso

Acesso restrito a dois roles:
- `admin_geral` — acesso total (leitura, criação, edição, exclusão)
- `admin_ceo` — acesso total

Todos os outros roles (`admin_diretor`, `gerente`) **não têm acesso** a esta rota. A rota `/app/salarios` deve ser ocultada no sidebar e bloqueada via `ProtectedRoute` para roles sem permissão.

### Padrão de Importação em Massa

O fluxo de `ImportDocumentDialog` segue três etapas:

1. **Upload**: usuário faz upload de documento (PDF ou planilha Excel/CSV)
2. **Parse**: cliente processa o documento e extrai array de registros salariais
3. **Insert**: registros são inseridos em batch na tabela `pdi_salarios` via `supabase.from('pdi_salarios').insert(records)`

```ts
// Exemplo de insert em batch
const { error } = await supabase
  .from('pdi_salarios')
  .insert(parsedRecords)
```

O parse acontece no cliente (sem backend API) — usar bibliotecas como `xlsx` para planilhas ou `pdf-parse` para PDFs quando disponíveis.

---

## Imports

```ts
import { useSalarios } from '@salarios/hooks/useSalarios'
import SalarioForm from '@salarios/components/salarios/SalarioForm'
import ImportDocumentDialog from '@salarios/components/salarios/ImportDocumentDialog'
```

---

## Restrições

1. **Acesso restrito**: nunca expor dados de `pdi_salarios` para roles sem permissão — RLS garante no banco, mas a UI também deve ocultar
2. **Sem API backend**: todo processamento de documento acontece no cliente
3. **Histórico salarial**: cada colaborador pode ter múltiplos registros com datas de vigência diferentes — não sobrescrever registros anteriores
4. **Dados sensíveis**: não logar ou exibir salários em mensagens de erro ou toasts de forma detalhada

---

## Modo Standalone vs Delegado

**Standalone**: clonar para trabalhar no repositório salarial de forma isolada. Requer credenciais com role `admin_geral` ou `admin_ceo` para acessar os dados via Supabase.

**Delegado**: o orquestrador injeta este módulo ao coordenar tarefas que relacionem salários com dados de colaboradores (organograma) ou benefícios.
