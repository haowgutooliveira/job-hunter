from app.modules.job_search.filters import matches
from app.modules.job_search.normalize import NormalizedJob


def job(title="Senior Product Manager", location="Remote - Brazil", work_model="REMOTE"):
    return NormalizedJob(external_id="1", title=title, url="https://x.com/1", source="LEVER", location=location, work_model=work_model)


def test_sem_filtros_aceita_tudo():
    assert matches(job(), keywords=None, location=None, work_model=None)


def test_keywords_qualquer_termo_no_titulo_sem_caso_nem_acento():
    assert matches(job(title="Gerente de Produção"), keywords=["producao"], location=None, work_model=None)
    assert matches(job(), keywords=["growth", "PRODUCT manager"], location=None, work_model=None)
    assert not matches(job(), keywords=["designer"], location=None, work_model=None)


def test_localizacao_por_substring():
    assert matches(job(), keywords=None, location="brazil", work_model=None)
    assert not matches(job(), keywords=None, location="portugal", work_model=None)


def test_work_model_desconhecido_passa_no_filtro():
    assert matches(job(work_model="UNKNOWN"), keywords=None, location=None, work_model="REMOTE")
    assert not matches(job(work_model="ONSITE"), keywords=None, location=None, work_model="REMOTE")


def test_filtros_combinados_exigem_todos():
    assert matches(job(), keywords=["product"], location="brazil", work_model="REMOTE")
    assert not matches(job(), keywords=["product"], location="portugal", work_model="REMOTE")
