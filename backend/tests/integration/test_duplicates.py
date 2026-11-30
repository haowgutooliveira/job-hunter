from app.modules.applications.models import Application
from app.modules.jobs.duplicates import find_duplicates
from app.modules.jobs.models import Job


def _add(db, **kw):
    values = {"title": "Gerente de Produto", "company": "Acme", "url": "https://x.com/1", "source": "MANUAL"}
    values.update(kw)
    job = Job(**values)
    db.add(job)
    db.commit()
    return job


def test_duplicata_exata_por_url_ignora_rastreio(db):
    job = _add(db, url="https://x.com/vaga/1")
    r = find_duplicates(db, url="https://x.com/vaga/1/?utm_source=email")
    assert r.exact.id == job.id


def test_duplicata_exata_por_fonte_e_id_mesmo_com_url_diferente(db):
    job = _add(db, url="https://x.com/a", source="GUPY", external_id="123")
    r = find_duplicates(db, url="https://outro.com/b", source="GUPY", external_id="123")
    assert r.exact.id == job.id


def test_mesmo_id_em_fonte_diferente_nao_e_duplicata(db):
    _add(db, url="https://x.com/a", source="GUPY", external_id="123")
    r = find_duplicates(db, url="https://outro.com/b", source="LINKEDIN", external_id="123")
    assert r.exact is None


def test_similar_por_empresa_e_cargo_ignora_acento_caixa_e_pontuacao(db):
    job = _add(db, title="Gerente de Produção", company="Acme Tecnologia")
    r = find_duplicates(db, title="  GERENTE de producao!! ", company="acme, tecnologia")
    assert r.exact is None
    assert [j.id for j in r.similar] == [job.id]


def test_sem_similares_retorna_vazio(db):
    _add(db, title="Analista de Dados", company="Acme")
    r = find_duplicates(db, title="Gerente de Produto", company="Acme")
    assert r.exact is None
    assert r.similar == []


def test_mesma_empresa_com_cargo_diferente_nao_e_similar(db):
    _add(db, title="Analista de Dados", company="Acme")
    assert find_duplicates(db, title="Analista de Produto", company="Acme").similar == []


def test_vaga_exata_nao_se_repete_em_similares(db):
    job = _add(db, url="https://x.com/1", title="Gerente de Produto", company="Acme")
    r = find_duplicates(db, url="https://x.com/1", title="Gerente de Produto", company="Acme")
    assert r.exact.id == job.id
    assert r.similar == []


def test_vaga_com_application_tambem_e_detectada(db):
    job = _add(db)
    db.add(Application(job_id=job.id))
    db.commit()
    assert find_duplicates(db, url=job.url).exact.id == job.id
    assert find_duplicates(db, title=job.title, company=job.company).similar[0].id == job.id
