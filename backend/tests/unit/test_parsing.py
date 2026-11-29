from app.modules.jobs.parsing import fold, html_to_text, infer_work_model


def test_fold_remove_acentos_e_caixa():
    assert fold("Gerente de Produção") == "gerente de producao"


def test_html_to_text_remove_tags_e_desescapa_entidades():
    assert html_to_text("&lt;p&gt;Lead &lt;b&gt;growth&lt;/b&gt;&lt;/p&gt;") == "Lead growth"
    assert html_to_text("<p>A &amp; B</p><p>C</p>") == "A & B\nC"


def test_html_to_text_vazio_retorna_none():
    assert html_to_text(None) is None
    assert html_to_text("   ") is None


def test_work_model_por_campo_estruturado():
    assert infer_work_model("remote", None) == "REMOTE"
    assert infer_work_model("Hybrid", "São Paulo") == "HYBRID"
    assert infer_work_model("on-site", None) == "ONSITE"
    assert infer_work_model("onsite", None) == "ONSITE"


def test_work_model_por_texto_da_localizacao():
    assert infer_work_model(None, "Remote - Brazil") == "REMOTE"
    assert infer_work_model(None, "Híbrido - São Paulo") == "HYBRID"
    assert infer_work_model(None, "Presencial - Campinas") == "ONSITE"


def test_work_model_desconhecido_quando_nao_ha_informacao():
    assert infer_work_model(None, None) == "UNKNOWN"
    assert infer_work_model(None, "São Paulo") == "UNKNOWN"
