package com.smartbus.service;

import com.smartbus.model.LigneInfo;
import com.smartbus.repository.LigneRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class LigneService {

    private final LigneRepository repository;

    public LigneService(LigneRepository repository) {
        this.repository = repository;
    }

    public List<LigneInfo> lignes() {
        return repository.listerLignes();
    }
}
