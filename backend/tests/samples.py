"""Payloads de exemplo no formato dos endpoints públicos de cada ATS."""


def gh_job(id=4001, title="Senior Product Manager", location="Remote - Brazil", content="&lt;p&gt;Lead &lt;b&gt;growth&lt;/b&gt; for B2B SaaS&lt;/p&gt;", token="acme"):
    return {
        "id": id,
        "title": title,
        "absolute_url": f"https://boards.greenhouse.io/{token}/jobs/{id}",
        "location": {"name": location},
        "updated_at": "2026-11-01T10:00:00-03:00",
        "content": content,
    }


def lever_posting(id="abc-123", text="Growth Manager", location="São Paulo", workplace="hybrid", token="globex", created=1730000000000):
    return {
        "id": id,
        "text": text,
        "hostedUrl": f"https://jobs.lever.co/{token}/{id}",
        "categories": {"location": location, "commitment": "Full-time"},
        "workplaceType": workplace,
        "descriptionPlain": "Own the growth funnel.",
        "createdAt": created,
    }


def ashby_job(id="uuid-1", title="Product Marketing Manager", location="Remote", is_remote=True, token="initech", comp=True):
    job = {
        "id": id,
        "title": title,
        "location": location,
        "isRemote": is_remote,
        "jobUrl": f"https://jobs.ashbyhq.com/{token}/{id}",
        "descriptionPlain": "Position our product.",
        "publishedAt": "2026-11-01T10:00:00.000+00:00",
    }
    if comp:
        job["compensation"] = {
            "summaryComponents": [
                {"compensationType": "Salary", "interval": "1 YEAR", "currencyCode": "USD", "minValue": 100000, "maxValue": 150000}
            ]
        }
    return job
