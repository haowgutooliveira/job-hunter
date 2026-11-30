import pytest

from app.modules.jobs.text_parser import MAX_TEXT_LENGTH, parse_job_text

TEXTO_ROTULADO = """Cargo: Analista de Produto Sênior
Empresa: Acme Tecnologia
Local: São Paulo, SP
Modelo: Híbrido
Salário: R$ 8.000 a R$ 12.000
Link: https://www.exemplo.com.br/vagas/123?utm_source=email.
Responsabilidades: priorizar o backlog.
"""

TEXTO_LINKEDIN = """Gerente de Produto
Acme Tecnologia · São Paulo, SP (Híbrido)
Sobre a vaga
Liderar a estratégia do produto.
"""


def test_parser_extrai_campos_por_rotulos():
    r = parse_job_text(TEXTO_ROTULADO)
    assert r.title == "Analista de Produto Sênior"
    assert r.company == "Acme Tecnologia"
    assert r.location == "São Paulo, SP"
    assert r.work_model == "HYBRID"
    assert r.missing == []


def test_parser_reconhece_formato_do_linkedin():
    r = parse_job_text(TEXTO_LINKEDIN)
    assert r.title == "Gerente de Produto"
    assert r.company == "Acme Tecnologia"
    assert r.location == "São Paulo, SP (Híbrido)"
    assert r.work_model == "HYBRID"


def test_parser_usa_primeira_linha_curta_como_titulo():
    r = parse_job_text("Analista de Dados Pleno\nVenha crescer conosco numa empresa dinâmica.")
    assert r.title == "Analista de Dados Pleno"
    assert "company" in r.missing


@pytest.mark.parametrize(
    "texto, esperado",
    [
        ("Modelo: Remoto", "REMOTE"),
        ("Regime: Presencial", "ONSITE"),
        ("Modalidade: Híbrida", "HYBRID"),
    ],
)
def test_parser_infere_modelo_de_trabalho(texto, esperado):
    r = parse_job_text("Cargo: Analista\n" + texto)
    assert r.work_model == esperado


def test_parser_infere_modelo_pelo_corpo_quando_nao_ha_rotulo():
    r = parse_job_text("Cargo: Analista\nO trabalho é 100% remoto.")
    assert r.work_model == "REMOTE"


def test_parser_extrai_faixa_salarial_em_reais():
    r = parse_job_text("Cargo: Analista\nSalário: R$ 8.000,00 - R$ 12.000,00")
    assert (r.salary_min, r.salary_max, r.salary_currency) == (8000, 12000, "BRL")
    assert "salary" not in r.missing


def test_parser_faixa_invertida_e_corrigida_para_min_menor_que_max():
    r = parse_job_text("Cargo: Analista\nR$ 12.000 a R$ 8.000")
    assert (r.salary_min, r.salary_max) == (8000, 12000)


def test_parser_extrai_url_do_texto_sem_pontuacao_final():
    r = parse_job_text(TEXTO_ROTULADO)
    assert r.url == "https://www.exemplo.com.br/vagas/123?utm_source=email"


def test_parser_lista_campos_ausentes_em_missing():
    r = parse_job_text("Cargo: Analista")
    assert r.title == "Analista"
    assert set(r.missing) == {"company", "location", "work_model", "salary", "url"}


def test_parser_texto_parcial_nao_falha():
    r = parse_job_text("Oportunidade incrível!!! Candidate-se já.")
    assert isinstance(r.missing, list)
    assert r.description


def test_parser_limpa_html_e_entidades():
    r = parse_job_text("<p>Cargo: Analista</p><p>Empresa: Acme &amp; Filhos</p>")
    assert r.company == "Acme & Filhos"
    assert "<" not in r.description


def test_parser_descricao_e_o_texto_limpo():
    r = parse_job_text("  Cargo: Analista  \n\n\n  Empresa: Acme  ")
    assert r.description == "Cargo: Analista\nEmpresa: Acme"


def test_parser_rejeita_texto_acima_do_limite():
    with pytest.raises(ValueError):
        parse_job_text("a" * (MAX_TEXT_LENGTH + 1))
